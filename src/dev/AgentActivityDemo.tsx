import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import AgentActivityPanel from "../components/AgentActivityPanel";
import { createAgentActivityTracker } from "../agentActivity";
import { createActivityFixture } from "./activityFixture";

export default function AgentActivityDemo() {
    const [tracker] = useState(createAgentActivityTracker);
    const activities = useSyncExternalStore(tracker.subscribe, tracker.getSnapshot);
    const [response, setResponse] = useState("");
    const active = useRef<ReturnType<typeof createActivityFixture> | null>(null);
    const activity = activities.at(-1);

    useEffect(() => () => {
        tracker.requestCancellation();
        active.current?.abortRun();
        active.current = null;
    }, [tracker]);

    async function run(fail: boolean) {
        if (active.current) return;
        const agent = createActivityFixture(700, fail);
        active.current = agent;
        const userMessageId = crypto.randomUUID();
        const id = tracker.begin();
        const subscription = agent.subscribe(tracker.subscriber);
        setResponse("");
        try {
            agent.addMessage({ role: "user", id: userMessageId, content: "Run the local activity demo." });
            await agent.runAgent();
            const reply = agent.messages.findLast(message => message.role === "assistant" && message.content);
            if (active.current === agent && typeof reply?.content === "string") setResponse(reply.content);
        } catch (error) {
            tracker.finish(id, userMessageId, error instanceof Error && error.name === "AbortError" ? "cancelled" : "failed");
        } finally {
            subscription.unsubscribe();
            if (active.current === agent) active.current = null;
            tracker.finish(id, userMessageId);
        }
    }

    const running = activity?.status === "processing";
    return (
        <main className="luvelo-widget" style={{ maxWidth: "40rem", margin: "3rem auto", padding: "0 1rem" }}>
            <h1>Agent activity demo</h1>
            <p>Development fixture. Events are generated in this browser.</p>
            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
                <button type="button" disabled={running} onClick={() => void run(false)}>Run demo</button>
                <button type="button" disabled={running} onClick={() => void run(true)}>Simulate error</button>
                <button type="button" disabled={!running} onClick={() => {
                    tracker.requestCancellation();
                    active.current?.abortRun();
                }}>Cancel</button>
            </div>
            {activity && <AgentActivityPanel key={activity.id} activity={activity} />}
            {response && <p>{response}</p>}
        </main>
    );
}
