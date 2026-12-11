/**
 * Shared Luvelo visual tokens and base sandbox CSS reset used across all
 * Open Generative UI components rendered inside `about:srcdoc` iframes.
 */
export const LUVELO_OPEN_GEN_UI_TOKENS = {
    accentCrimson: "#BE1230",
    accentCrimsonHover: "#9F1239",
    accentCrimsonBand: "rgba(190, 18, 48, 0.10)",
    softRose: "#FFF1F2",
    roseBorder: "#FECDD3",
    roseRail: "#F1C4CE",
    roseLabel: "#7F3346",
    ink: "#1F2937",
    mutedSlate: "#64748B",
    badgeSlateText: "#475569",
    border: "#E2E8F0",
    divider: "#EDF2F7",
    surfaceWhite: "#FFFFFF",
    surfaceSoft: "#F8FAFC",
    surfaceAlt: "#FAFBFD",
    headerMutedBg: "#F1F5F9",
    infoBg: "#EFF6FF",
    infoBorder: "#BFDBFE",
    infoText: "#1D4E89",
    warningBg: "#FFFBEB",
    warningBorder: "#FDE68A",
    warningText: "#92400E",
} as const;

export const LUVELO_SANDBOX_BASE_CSS_RULES = [
    "* { box-sizing: border-box; }",
    `body { margin: 0; padding: 6px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: ${LUVELO_OPEN_GEN_UI_TOKENS.ink}; background: transparent; line-height: 1.45; font-size: 13px; }`,
].join(" ");
