import { createRoot, type Root } from "react-dom/client";
import App, { type AppProps } from "./App";
import {
    DEFAULT_CLINICAL_CONTEXT,
    type ClinicalApplicationContext,
} from "./ClinicalContext.types";
import { getOpenGenerativeUiPrompt } from "./openGenerativeUiPrompt";
import ContractValidation from "./components/ContractValidation";

export type MountOptions = Omit<AppProps, "patientHealthId">;

const DEFAULT_CONTAINER_ID = "b1-body";
interface MountedRoot {
    container: HTMLElement;
    root: Root;
}

interface AppRoot extends MountedRoot {
    options: MountOptions;
    patientHealthId: string;
}

let currentHealthId = "";

const roots = new Map<string, AppRoot>();
const validationRoots = new Map<string, MountedRoot>();

function resolveTargetContainer(containerId: string): HTMLElement | null {
    const byId = document.getElementById(containerId);
    if (byId) return byId;

    if (containerId === DEFAULT_CONTAINER_ID) {
        return document.querySelector<HTMLElement>(
            '[data-block="AIFlow.PatientCareAgent"] .ca-panel > [id$="-body"]'
        );
    }

    return null;
}

// Mount CopilotKit into an OutSystems container

export function mount(
    containerId: string = DEFAULT_CONTAINER_ID,
    patientHealthId: string = "",
    options: MountOptions = {}
) {
    const targetId = containerId?.trim() || DEFAULT_CONTAINER_ID;
    const container = resolveTargetContainer(targetId);

    if (!container) {
        console.error(
            "CopilotKit container not found:",
            targetId
        );

        return;
    }

    const normalizedPatientHealthId =
        (patientHealthId ?? "").toString().trim() || currentHealthId;
    if (normalizedPatientHealthId) currentHealthId = normalizedPatientHealthId;
    const rootKey = container.id || targetId;
    const element = renderApp(container, normalizedPatientHealthId, options);

    const existingRoot = roots.get(rootKey);

    if (existingRoot) {
        if (existingRoot.container === container && container.isConnected) {
            existingRoot.options = options;
            existingRoot.patientHealthId = normalizedPatientHealthId;
            existingRoot.root.render(element);
            return;
        }

        existingRoot.root.unmount();
        roots.delete(rootKey);
    }

    const root = createRoot(container);

    roots.set(rootKey, {
        container,
        root,
        options,
        patientHealthId: normalizedPatientHealthId,
    });

    root.render(element);
}

function renderApp(
    container: HTMLElement,
    patientHealthId: string,
    options: MountOptions
) {
    const resolvedMode = options.mode ?? "embedded";
    const resolvedHideHeader =
        options.hideHeader ?? Boolean(container.closest(".ca-panel"));

    return (
        <App
            key={`${patientHealthId}:${resolvedMode}:${options.transport ?? ""}:${options.agentId ?? ""}:${options.cloudUrl ?? ""}`}
            patientHealthId={patientHealthId}
            mode={resolvedMode}
            transport={options.transport}
            publicApiKey={options.publicApiKey}
            agentId={options.agentId}
            cloudUrl={options.cloudUrl}
            agentHeaders={options.agentHeaders}
            hideHeader={resolvedHideHeader}
        />
    );
}

export function setHealthId(
    healthId: unknown,
    containerId?: string
): void {
    const normalized =
        healthId === null || healthId === undefined
            ? ""
            : String(healthId).trim();

    currentHealthId = normalized;

    const current = window.LuveloClinicalContext;
    if (current) {
        setContext({ ...current, patientHealthId: normalized });
    }

    const targetKey = containerId?.trim();
    for (const [key, entry] of roots) {
        if (targetKey && key !== targetKey) continue;
        if (!entry.container.isConnected) continue;
        if (entry.patientHealthId === normalized) continue;
        entry.patientHealthId = normalized;
        entry.root.render(
            renderApp(entry.container, normalized, entry.options)
        );
    }
}

export function getHealthId(): string {
    return currentHealthId;
}

export function mountValidation(containerId: string) {
    const targetId = containerId?.trim();
    if (!targetId) {
        console.error("[SD1-SDM1 validation] A container ID is required.");
        return;
    }

    const container = document.getElementById(targetId);
    if (!container) {
        console.error("[SD1-SDM1 validation] Container not found:", targetId);
        return;
    }

    const existingRoot = validationRoots.get(targetId);
    if (existingRoot) {
        if (existingRoot.container === container && container.isConnected) {
            existingRoot.root.render(<ContractValidation />);
            return;
        }
        existingRoot.root.unmount();
        validationRoots.delete(targetId);
    }

    const root = createRoot(container);
    validationRoots.set(targetId, { container, root });
    root.render(<ContractValidation />);
}

export function unmountValidation(containerId: string) {
    const targetId = containerId?.trim();
    if (!targetId) return;
    const mountedRoot = validationRoots.get(targetId);
    if (!mountedRoot) return;
    mountedRoot.root.unmount();
    validationRoots.delete(targetId);
}

// Push or update OutSystems clinical context into the mounted widget

export function setContext(
    context: Partial<ClinicalApplicationContext> & {
        data?: Record<string, unknown>;
    }
) {
    const nextContext: ClinicalApplicationContext = {
        ...DEFAULT_CLINICAL_CONTEXT,
        ...context,
        patientHealthId:
            context.patientHealthId?.toString().trim() || currentHealthId,
        data: context.data ?? {},
    };

    window.LuveloClinicalContext = nextContext;
    window.dispatchEvent(
        new CustomEvent("luvelo:context-updated", {
            detail: nextContext,
        })
    );
}


// Return the Open Generative UI routing prompt for backend / CopilotKit Cloud agent setup

export function getOpenUIPrompt(): string {
    return getOpenGenerativeUiPrompt();
}


// Unmount CopilotKit

export function unmount(containerId: string = DEFAULT_CONTAINER_ID) {

    const targetId = containerId?.trim() || DEFAULT_CONTAINER_ID;
    const container = resolveTargetContainer(targetId);
    const rootKey = container?.id || targetId;
    const mountedRoot = roots.get(rootKey) ?? roots.get(targetId);

    if (mountedRoot) {
        mountedRoot.root.unmount();
        for (const [key, value] of roots) {
            if (value === mountedRoot) {
                roots.delete(key);
            }
        }
    }
}