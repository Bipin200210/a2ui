import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { A2UIProvider, A2UIRenderer, useA2UIActions, useA2UIError } from "@copilotkit/a2ui-renderer";
import { luveloA2uiCatalog } from "./catalog";
import { readA2UIEnvelope, type A2UIEnvelope } from "./envelope";
import A2UISkeleton from "./A2UISkeleton";
import "./a2ui.css";

export { readA2UIEnvelope, type A2UIEnvelope };

/**
 * Renders the agent's plain-text A2UI envelope:
 * {"api_name":"…","text_fallback":"…","a2ui_operations":[{createSurface…},{updateComponents…}]}
 * The ODC agent replies with this JSON as ordinary assistant text, so it is parsed here
 * and drawn with the Luvelo catalog.
 */

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        console.error("[A2UI] Rendering failed; showing text fallback.");
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}

function Surface({ envelope, fallback }: { envelope: A2UIEnvelope; fallback: ReactNode }) {
    const { processMessages } = useA2UIActions();
    const error = useA2UIError();
    const [state, setState] = useState<"pending" | "ready" | "failed">("pending");
    const done = useRef(false);
    useEffect(() => {
        if (done.current) return;
        done.current = true;
        try {
            processMessages(envelope.operations as Parameters<typeof processMessages>[0]);
            setState("ready");
        } catch {
            console.error("[A2UI] processMessages failed.");
            setState("failed");
        }
    }, [envelope, processMessages]);
    if (error || state === "failed") return <>{fallback}</>;
    if (state === "pending") return <A2UISkeleton />;
    return <A2UIRenderer surfaceId={envelope.surfaceId} />;
}

export default function A2UIMessage({ envelope }: { envelope: A2UIEnvelope }) {
    const fallback = useMemo(
        () => (
            <div className="la-fallback">
                {envelope.textFallback.replace(/\n?API Name:[^\n]*\s*$/i, "") || "Unable to display the structured response."}
            </div>
        ),
        [envelope]
    );
    return (
        <div className="la-message">
            <Boundary fallback={fallback}>
                <A2UIProvider catalog={luveloA2uiCatalog}>
                    <Surface envelope={envelope} fallback={fallback} />
                </A2UIProvider>
            </Boundary>
        </div>
    );
}
