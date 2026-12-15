(function initializeCopilotKit() {
    const CONTAINER_CLASS = "copilotkit-container";
    const CONTAINER_ID = "copilotkit-root";
    const OBSERVER_PROPERTY = "__copilotKitObserver";

    const activeScreen = document.querySelector(".active-screen") || document;
    const container = activeScreen.querySelector("." + CONTAINER_CLASS);

    if (!container) {
        console.error("[CopilotKit] Container not found.");
        return;
    }

    const embed = window.CopilotKitEmbed;
    if (!embed || typeof embed.mount !== "function") {
        console.error("[CopilotKit] Bundle not loaded.");
        return;
    }

    if (!container.id) {
        container.id = CONTAINER_ID;
    }
    const mountId = container.id;

    container.style.width = "0";
    container.style.height = "0";
    container.style.minHeight = "0";

    const previousObserver = container[OBSERVER_PROPERTY];
    if (previousObserver) {
        previousObserver.disconnect();
    }

    const cleanupObserver = new MutationObserver(function () {
        if (container.isConnected) {
            return;
        }
        cleanupObserver.disconnect();
        if (container[OBSERVER_PROPERTY] === cleanupObserver) {
            delete container[OBSERVER_PROPERTY];
        }
        if (!document.getElementById(mountId)) {
            embed.unmount(mountId);
        }
    });

    container[OBSERVER_PROPERTY] = cleanupObserver;
    cleanupObserver.observe(document.body, { childList: true, subtree: true });

    // Pass the screen's patient Health ID (JS node input "PatientHealthId").
    const patientHealthId = String(
        (typeof $parameters !== "undefined" && $parameters.PatientHealthId) || ""
    ).trim();

    embed.setContext({
        source: "OutSystems",
        patientHealthId: patientHealthId,
        application: "Sandbox_Solverines",
        screen: "OpenGuiTest",
        data: {},
    });

    requestAnimationFrame(function () {
        if (!container.isConnected) {
            cleanupObserver.disconnect();
            return;
        }

        embed.mount(mountId, patientHealthId, {
            mode: "floating",
            transport: "cloud",
            hideHeader: false,
            agentId: "patient-care-agent",
            publicApiKey: "ck_pub_2627eeaf86179e3badcbd440ae738e31",
            cloudUrl: "https://api.cloud.copilotkit.ai/copilotkit/v1",
        });

        console.log("[CopilotKit] Mounted successfully.");
    });
})();
