(function initializeOpenGuiTestCopilotKit() {
    const CONTAINER_CLASS = "copilotkit-container";
    const CONTAINER_ID = "copilotkit-root";
    const OBSERVER_PROPERTY = "__copilotKitOpenGuiTestObserver";

    const activeScreen = document.querySelector(".active-screen");
    const container = activeScreen?.querySelector("." + CONTAINER_CLASS);

    if (!container) {
        console.error("[CopilotKit] Container not found.");
        return;
    }

    const embed = window.CopilotKitEmbed;
    if (!embed || typeof embed.mount !== "function") {
        console.error("[CopilotKit] Bundle not loaded.");
        return;
    }

    container.id = CONTAINER_ID;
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

        if (!document.getElementById(CONTAINER_ID)) {
            embed.unmount(CONTAINER_ID);
        }
    });

    container[OBSERVER_PROPERTY] = cleanupObserver;
    cleanupObserver.observe(document.body, {
        childList: true,
        subtree: true,
    });

    embed.setContext({
        source: "OutSystems",
        application: "Sandbox_Solverines",
        screen: "OpenGuiTest",
        data: {},
    });

    requestAnimationFrame(function () {
        if (!container.isConnected) {
            cleanupObserver.disconnect();
            return;
        }

        embed.mount(CONTAINER_ID, "", {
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
