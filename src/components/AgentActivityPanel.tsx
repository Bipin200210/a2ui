import { useEffect, useId, useState } from "react";
import type { AgentActivity, ActivityStatus } from "../agentActivity";
import "./AgentActivityPanel.css";

const statusLabels: Record<ActivityStatus, string> = {
    processing: "Processing",
    completed: "Completed",
    failed: "Failed",
    cancelled: "Cancelled",
    interrupted: "Interrupted",
    ended: "Request ended",
};

function seconds(ms: number) {
    return (Math.max(0, ms) / 1000).toFixed(1) + " s";
}

export default function AgentActivityPanel({ activity }: { activity: AgentActivity }) {
    const detailsId = useId();
    const running = activity.status === "processing";
    const [runningOpen, setRunningOpen] = useState(true);
    const [finishedOpen, setFinishedOpen] = useState(false);
    const open = running ? runningOpen : finishedOpen;
    const [now, setNow] = useState(() => performance.now());

    useEffect(() => {
        if (!running) return;
        const timer = window.setInterval(() => setNow(performance.now()), 100);
        return () => window.clearInterval(timer);
    }, [running]);

    return (
        <section className="lv-agent-activity">
            <button
                type="button"
                className="lv-agent-activity-toggle"
                aria-expanded={open}
                aria-controls={detailsId}
                onClick={() => running ? setRunningOpen(!open) : setFinishedOpen(!open)}
            >
                <span className="lv-agent-activity-title">Agent activity</span>
                <span role="status">{statusLabels[activity.status]}</span>
                <span className="lv-agent-activity-time">Elapsed {seconds((activity.endedAt ?? now) - activity.startedAt)}</span>
                <span className="lv-agent-activity-chevron" aria-hidden="true" />
            </button>
            <div id={detailsId} hidden={!open} className="lv-agent-activity-details">
                <p className="lv-agent-activity-timing-note">Times are relative to submission. AG-UI times show browser receipt.</p>
                <ol aria-label="Request and AG-UI timeline">
                    {activity.entries.map((entry, index) => (
                        <li key={index}>
                            <span>{entry.label} <small>{entry.source === "local" ? "Local" : "AG-UI"}</small></span>
                            <span className="lv-agent-activity-time">{seconds(entry.elapsedMs)}</span>
                        </li>
                    ))}
                </ol>
                {activity.entries.length === 1 && (
                    <p>{running ? "Waiting for agent updates…" : "No agent events were received."}</p>
                )}
            </div>
        </section>
    );
}
