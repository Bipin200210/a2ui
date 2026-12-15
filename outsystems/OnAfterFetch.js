(function passHealthIdToCopilotKit(healthId) {
    const embed = window.CopilotKitEmbed;
    if (!embed || typeof embed.setHealthId !== "function") {
        console.error("[CopilotKit] Bundle not loaded.");
        return;
    }

    embed.setHealthId(healthId);
    console.log("[CopilotKit] Health ID set:", healthId);
})($parameters.HealthId);
