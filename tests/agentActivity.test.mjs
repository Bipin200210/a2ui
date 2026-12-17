import test from "node:test";
import assert from "node:assert/strict";
import { createAgentActivityTracker } from "../src/agentActivity.ts";
import { createActivityFixture } from "../src/dev/activityFixture.ts";

function runParams(runId, userMessageId, threadId = "thread") {
    return { input: { threadId, runId, messages: [{ id: userMessageId, role: "user" }] } };
}

test("times the visible request before events and across continuation runs", () => {
    let now = 50;
    const tracker = createAgentActivityTracker(() => now);
    const first = runParams("first", "visible");
    const continuation = runParams("continuation", "visible");
    const unrelated = runParams("unrelated", "other");
    const id = tracker.begin("previous");
    assert.equal(tracker.getSnapshot()[0].status, "processing");
    assert.equal(tracker.getSnapshot()[0].startedAt, 50);
    now = 150;
    tracker.subscriber.onRunInitialized(first);
    tracker.subscriber.onEvent({ ...first, event: { type: "RUN_STARTED" } });
    tracker.subscriber.onRunInitialized(unrelated);
    tracker.subscriber.onEvent({ ...unrelated, event: { type: "STEP_STARTED" } });
    tracker.subscriber.onRunFinishedEvent({ ...first, outcome: "success" });
    assert.equal(tracker.getSnapshot()[0].status, "processing");
    tracker.subscriber.onRunInitialized(continuation);
    now = 230;
    tracker.subscriber.onEvent({ ...continuation, event: { type: "STEP_STARTED", stepName: "patient data" } });
    tracker.subscriber.onRunFinishedEvent({ ...continuation, outcome: "success" });
    now = 250;
    tracker.finish(id, "visible");
    assert.deepEqual(tracker.getSnapshot()[0], {
        id, userMessageId: "visible", status: "completed", startedAt: 50, endedAt: 250,
        entries: [
            { source: "local", label: "Request submitted", elapsedMs: 0 },
            { source: "ag-ui", label: "Agent run start received", elapsedMs: 100 },
            { source: "ag-ui", label: "Step started", elapsedMs: 180 },
        ],
    });
});

test("isolates sequential requests and patient scope, ignoring late events", () => {
    const tracker = createAgentActivityTracker();
    const oldRun = runParams("old-run", "old-user");
    const firstId = tracker.begin();
    tracker.subscriber.onRunInitialized(oldRun);
    tracker.finish(firstId);
    const secondId = tracker.begin("old-user");
    tracker.subscriber.onRunInitialized(oldRun);
    tracker.subscriber.onEvent({ ...oldRun, event: { type: "RUN_STARTED" } });
    tracker.finish(firstId, "old-user", "failed");
    assert.equal(tracker.getSnapshot()[1].status, "processing");
    assert.deepEqual(tracker.getSnapshot()[1].entries.map(({ source }) => source), ["local"]);
    tracker.finish(secondId, "new-user", "failed");
    assert.deepEqual(tracker.getSnapshot().map(({ status }) => status), ["ended", "failed"]);

    const otherPatient = createAgentActivityTracker();
    otherPatient.subscriber.onRunInitialized(oldRun);
    otherPatient.subscriber.onEvent({ ...oldRun, event: { type: "RUN_STARTED" } });
    assert.deepEqual(otherPatient.getSnapshot(), []);
});

test("keeps only safe labels and distinguishes request failure, cancellation and interruption", () => {
    const tracker = createAgentActivityTracker();
    const params = runParams("run", "user");
    const id = tracker.begin();
    tracker.subscriber.onRunInitialized(params);
    for (const event of [
        { type: "TOOL_CALL_START", toolCallName: "private tool name" },
        { type: "TOOL_CALL_ARGS", toolCallId: "tool", delta: "patient data" },
        { type: "TOOL_CALL_ARGS", toolCallId: "tool", delta: "more patient data" },
        { type: "ACTIVITY_SNAPSHOT", content: { private: "patient data" } },
        { type: "ACTIVITY_DELTA", patch: [{ value: "patient data" }] },
        { type: "RUN_ERROR", message: "private error" },
    ]) tracker.subscriber.onEvent({ ...params, event });
    tracker.subscriber.onRunErrorEvent(params);
    tracker.finish(id);
    const [failed] = tracker.getSnapshot();
    assert.equal(failed.status, "failed");
    assert.deepEqual(failed.entries.map(entry => entry.label), [
        "Request submitted", "Tool call requested", "Tool arguments received", "Activity reported", "Activity updated", "Run error received",
    ]);

    const cancelled = tracker.begin();
    tracker.requestCancellation();
    tracker.finish(cancelled, undefined, "failed");
    assert.equal(tracker.getSnapshot().at(-1).status, "cancelled");

    const interrupted = tracker.begin();
    tracker.subscriber.onRunInitialized(params);
    tracker.subscriber.onRunFinishedEvent({ ...params, outcome: "interrupt" });
    tracker.finish(interrupted);
    assert.equal(tracker.getSnapshot().at(-1).status, "interrupted");
});

test("the demo delivers actual incremental SSE callbacks to the tracker", async () => {
    const tracker = createAgentActivityTracker();
    const agent = createActivityFixture(20);
    const subscription = agent.subscribe(tracker.subscriber);
    const id = tracker.begin();
    agent.addMessage({ id: "demo-user", role: "user", content: "Fixture request" });
    const snapshots = [];
    const unsubscribe = tracker.subscribe(() => snapshots.push(tracker.getSnapshot()[0]));
    try {
        await agent.runAgent();
        tracker.finish(id);
    } finally {
        unsubscribe();
        subscription.unsubscribe();
    }
    const final = tracker.getSnapshot()[0];
    const intermediate = snapshots.find(item => item.entries.some(entry => entry.label === "Activity reported"));
    assert.equal(intermediate.status, "processing");
    assert.ok(!intermediate.entries.some(entry => entry.label === "Agent run end received"));
    assert.equal(final.status, "completed");
    assert.ok(final.entries.some(entry => entry.label === "Tool result received"));
    assert.ok(final.entries.some(entry => entry.label === "Activity updated"));
    assert.ok(final.entries.at(-1).elapsedMs > intermediate.entries.at(-1).elapsedMs);
});

test("records buffered AG-UI receipts separately from submission and total elapsed time", () => {
    let now = 100;
    const tracker = createAgentActivityTracker(() => now);
    const id = tracker.begin();
    const params = runParams("run", "user");
    tracker.subscriber.onRunInitialized(params);
    now = 7700;
    tracker.subscriber.onEvent({ ...params, event: { type: "RUN_STARTED", timestamp: 100 } });
    tracker.subscriber.onEvent({ ...params, event: { type: "RUN_FINISHED", timestamp: 7690 } });
    tracker.subscriber.onRunFinishedEvent({ ...params, outcome: "success" });
    now = 7730;
    tracker.finish(id);
    const [activity] = tracker.getSnapshot();
    assert.deepEqual(activity.entries.map(({ source, elapsedMs }) => [source, elapsedMs]), [
        ["local", 0], ["ag-ui", 7600], ["ag-ui", 7600],
    ]);
    assert.equal(activity.endedAt - activity.startedAt, 7630);
});

test("ignores stale and other-thread callbacks and requires a terminal outcome for the continuation", () => {
    const tracker = createAgentActivityTracker();
    const first = runParams("first", "user");
    const next = runParams("next", "user");
    const otherThread = runParams("next", "user", "other-thread");
    const id = tracker.begin();
    tracker.subscriber.onRunInitialized(first);
    tracker.subscriber.onRunFinishedEvent({ ...first, outcome: "success" });
    tracker.subscriber.onRunFinalized(first);
    tracker.subscriber.onRunInitialized(next);
    tracker.subscriber.onRunInitialized(otherThread);
    tracker.subscriber.onRunInitialized(first);
    tracker.subscriber.onEvent({ ...otherThread, event: { type: "STEP_STARTED" } });
    tracker.subscriber.onRunErrorEvent(first);
    tracker.subscriber.onEvent({ ...first, event: { type: "RUN_ERROR" } });
    tracker.subscriber.onRunFinalized(next);
    tracker.finish(id);
    const [activity] = tracker.getSnapshot();
    assert.equal(activity.status, "ended");
    assert.deepEqual(activity.entries.map(({ source }) => source), ["local"]);
});

test("replacing the agent subscription leaves one tracker receiving the stream", async () => {
    const agent = createActivityFixture(10);
    const previous = createAgentActivityTracker();
    const oldSubscription = agent.subscribe(previous.subscriber);
    previous.begin();
    oldSubscription.unsubscribe();
    const current = createAgentActivityTracker();
    const newSubscription = agent.subscribe(current.subscriber);
    const id = current.begin();
    agent.addMessage({ id: "demo-user", role: "user", content: "Fixture request" });
    try {
        await agent.runAgent();
        current.finish(id);
    } finally {
        newSubscription.unsubscribe();
    }
    assert.deepEqual(previous.getSnapshot()[0].entries.map(({ source }) => source), ["local"]);
    assert.equal(current.getSnapshot()[0].entries.filter(({ label }) => label === "Agent run start received").length, 1);
});

test("the delayed fixture reports a run error and can be cancelled before its first frame", async () => {
    for (const cancel of [false, true]) {
        const tracker = createAgentActivityTracker();
        const agent = createActivityFixture(20, true);
        const subscription = agent.subscribe(tracker.subscriber);
        const id = tracker.begin();
        agent.addMessage({ id: "demo-user", role: "user", content: "Fixture request" });
        try {
            const run = agent.runAgent();
            if (cancel) {
                tracker.requestCancellation();
                agent.abortRun();
            }
            await run.catch(() => {});
        } finally {
            tracker.finish(id);
            subscription.unsubscribe();
        }
        const final = tracker.getSnapshot()[0];
        assert.equal(final.status, cancel ? "cancelled" : "failed");
        assert.equal(final.entries.some(entry => entry.label === "Run error received"), !cancel);
        assert.equal(final.entries.some(entry => entry.label === "Agent processing started"), !cancel);
    }
});
