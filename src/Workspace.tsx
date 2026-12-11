import { useState } from "react";
import App from "./App";
import ContractValidation from "./components/ContractValidation";
import "./Workspace.css";

type WorkspaceTab = "chat" | "validation";

export default function Workspace() {
    const [activeTab, setActiveTab] = useState<WorkspaceTab>("chat");

    return (
        <div className="application-workspace">
            <header className="workspace-navigation">
                <div className="workspace-brand">Luvelo workspace</div>
                <nav aria-label="Application sections">
                    <button
                        type="button"
                        aria-current={activeTab === "chat" ? "page" : undefined}
                        onClick={() => setActiveTab("chat")}
                    >
                        Copilot assistant
                    </button>
                    <button
                        type="button"
                        aria-current={activeTab === "validation" ? "page" : undefined}
                        onClick={() => setActiveTab("validation")}
                    >
                        SD1–SDM1 validation
                    </button>
                </nav>
            </header>
            <div className="workspace-content">
                <div className="workspace-tab-panel" hidden={activeTab !== "chat"}>
                    <App mode="embedded" />
                </div>
                <div className="workspace-tab-panel" hidden={activeTab !== "validation"}>
                    <ContractValidation />
                </div>
            </div>
        </div>
    );
}
