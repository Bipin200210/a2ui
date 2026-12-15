import "./a2ui.css";

/**
 * Shimmer skeleton shown by CopilotKit (`a2ui.loadingComponent`) while an
 * A2UI surface is still arriving; the real component replaces it automatically.
 */
export default function A2UISkeleton() {
    return (
        <div className="la-card la-skeleton" aria-busy="true" aria-label="Loading">
            <span className="la-sk" style={{ width: "45%", height: 14 }} />
            <span className="la-sk la-sk-thin" style={{ width: "30%" }} />
            <span className="la-sk" style={{ width: "92%" }} />
            <span className="la-sk" style={{ width: "78%" }} />
            <span className="la-sk" style={{ width: "60%" }} />
        </div>
    );
}
