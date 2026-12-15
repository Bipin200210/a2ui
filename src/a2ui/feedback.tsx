import { useState } from "react";

export function Alert({ severity, title, message, dismissible }: {
    severity: string; title?: string; message: string; dismissible?: boolean;
}) {
    const [hidden, setHidden] = useState(false);
    if (hidden) return null;
    const kind = ["error", "warning", "success", "info"].includes(severity) ? severity : "info";
    return (
        <div className={`la-alert la-alert-${kind}`} role={kind === "error" || kind === "warning" ? "alert" : "status"}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                {kind === "success" ? (
                    <polyline points="7 12.5 10.5 16 17 9" />
                ) : kind === "info" ? (
                    <><line x1="12" y1="11" x2="12" y2="17" /><circle cx="12" cy="7.5" r="1" fill="currentColor" /></>
                ) : (
                    <><line x1="12" y1="7" x2="12" y2="13" /><circle cx="12" cy="17" r="1" fill="currentColor" /></>
                )}
            </svg>
            <div className="la-grow">
                {title ? <div className="la-strong">{title}</div> : null}
                <div>{message}</div>
            </div>
            {dismissible ? (
                <button type="button" className="la-x" aria-label="Dismiss" onClick={() => setHidden(true)}>×</button>
            ) : null}
        </div>
    );
}
