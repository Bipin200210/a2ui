import { EventType, type RunAgentInput } from "@ag-ui/core";
import type { AgentSubscriber } from "@ag-ui/client";

export type ActivityStatus = "processing" | "completed" | "failed" | "cancelled" | "interrupted" | "ended";
type FinalStatus = Exclude<ActivityStatus, "processing">;

export interface AgentActivity {
    id: number;
    userMessageId?: string;
    startedAt: number;
    endedAt?: number;
    status: ActivityStatus;
    entries: ReadonlyArray<{ source: "local" | "ag-ui"; label: string; elapsedMs: number }>;
}

const eventLabels: Partial<Record<EventType, string>> = {
    RUN_STARTED: "Agent run start received",
    RUN_FINISHED: "Agent run end received",
    RUN_ERROR: "Run error received",
    STEP_STARTED: "Step started",
    STEP_FINISHED: "Step finished",
    TOOL_CALL_START: "Tool call requested",
    TOOL_CALL_ARGS: "Tool arguments received",
    TOOL_CALL_END: "Tool call prepared",
    TOOL_CALL_RESULT: "Tool result received",
    ACTIVITY_SNAPSHOT: "Activity reported",
    ACTIVITY_DELTA: "Activity updated",
};

// Only these identifiers may select a display label. Never render arbitrary event payloads.
const stepLabels = new Map([
    ["call-agent", "Agent processing"],
    ["prepare-response", "Response preparation"],
]);
const toolLabels = new Map([
    ["AnalyzeMedicalFileAPI", "File analysis"],
    ["AskMedicalQuestionAPI", "Medical question"],
    ["SpecificDiseaseInfoAPI", "Disease information"],
]);

const runKey = ({ threadId, runId }: RunAgentInput) => JSON.stringify([threadId, runId]);

export function createAgentActivityTracker(now = () => performance.now()) {
    let snapshot: readonly AgentActivity[] = [];
    let nextId = 0;
    let active: {
        activity: AgentActivity;
        previousUserId?: string;
        threadId?: string;
        currentRun?: string;
        seenRuns: Set<string>;
        seenArguments: Set<string>;
        outcome?: FinalStatus;
    } | undefined;
    const listeners = new Set<() => void>();

    function publish(activity: AgentActivity) {
        snapshot = snapshot.some(item => item.id === activity.id)
            ? snapshot.map(item => item.id === activity.id ? activity : item)
            : [...snapshot, activity];
        for (const listener of listeners) listener();
    }

    function associate(userMessageId?: string) {
        if (!active || active.activity.userMessageId || !userMessageId || userMessageId === active.previousUserId) return;
        active.activity = { ...active.activity, userMessageId };
        publish(active.activity);
    }

    function markOutcome(input: RunAgentInput, outcome: FinalStatus) {
        if (!active || active.currentRun !== runKey(input) || active.outcome === "cancelled" || active.outcome === "failed") return;
        active.outcome = outcome;
    }

    const subscriber: AgentSubscriber = {
        onRunInitialized({ input }) {
            const userMessageId = input.messages.findLast(message => message.role === "user")?.id;
            if (!active || !userMessageId || userMessageId === active.previousUserId) return;
            if (active.threadId !== undefined && active.threadId !== input.threadId) return;
            if (active.activity.userMessageId && active.activity.userMessageId !== userMessageId) return;
            const key = runKey(input);
            if (active.seenRuns.has(key)) return;
            active.threadId = input.threadId;
            active.currentRun = key;
            active.seenRuns.add(key);
            active.seenArguments.clear();
            if (active.outcome === "completed" || active.outcome === "interrupted") active.outcome = undefined;
            associate(userMessageId);
        },
        onEvent({ event, input }) {
            if (!active || active.currentRun !== runKey(input) || !Object.hasOwn(eventLabels, event.type)) return;
            if (event.type === EventType.RUN_ERROR && active.outcome === "cancelled") return;
            let label = eventLabels[event.type as EventType]!;
            if ("stepName" in event && typeof event.stepName === "string") {
                const name = stepLabels.get(event.stepName);
                if (name) label = event.type === EventType.STEP_STARTED ? name + " started" : name + " finished";
            }
            if (event.type === EventType.TOOL_CALL_START && "toolCallName" in event && typeof event.toolCallName === "string") {
                const name = toolLabels.get(event.toolCallName);
                if (name) label = name + " tool requested";
            }
            if (event.type === EventType.TOOL_CALL_ARGS && "toolCallId" in event && typeof event.toolCallId === "string") {
                if (active.seenArguments.has(event.toolCallId)) return;
                active.seenArguments.add(event.toolCallId);
            }
            active.activity = {
                ...active.activity,
                entries: [...active.activity.entries, { source: "ag-ui", label, elapsedMs: now() - active.activity.startedAt }],
            };
            publish(active.activity);
        },
        onRunFinishedEvent({ input, outcome }) {
            markOutcome(input, outcome === "success" ? "completed" : outcome === "interrupt" ? "interrupted" : "cancelled");
        },
        onRunErrorEvent({ input }) {
            markOutcome(input, "failed");
        },
        onRunFailed({ input, error }) {
            markOutcome(input, error.name === "AbortError" ? "cancelled" : "failed");
        },
        onRunFinalized({ input }) {
            if (active && active.currentRun === runKey(input)) active.currentRun = undefined;
        },
    };

    return {
        subscriber,
        getSnapshot: () => snapshot,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        begin(previousUserId?: string) {
            const activity: AgentActivity = {
                id: ++nextId,
                status: "processing",
                startedAt: now(),
                entries: [{ source: "local", label: "Request submitted", elapsedMs: 0 }],
            };
            active = { activity, previousUserId, seenRuns: new Set(), seenArguments: new Set() };
            // Keep only the latest attempt that never produced a user message.
            snapshot = snapshot.filter(item => item.userMessageId);
            publish(activity);
            return activity.id;
        },
        requestCancellation() {
            if (active && !active.outcome) active.outcome = "cancelled";
        },
        finish(id: number, userMessageId?: string, outcome?: FinalStatus) {
            if (active?.activity.id !== id) return;
            associate(userMessageId);
            const activity: AgentActivity = {
                ...active.activity,
                status: active.outcome === "cancelled" ? "cancelled" : outcome ?? active.outcome ?? "ended",
                endedAt: now(),
            };
            active = undefined;
            publish(activity);
        },
    };
}
