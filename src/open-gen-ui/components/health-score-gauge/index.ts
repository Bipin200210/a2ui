import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Semi-circular SVG Health Score & Vitals Summary Gauge component.
 */
export const healthScoreGaugeSpec: OpenGenUiComponentSpec = {
    id: "health-score-gauge",
    name: "Health Score & Vitals Gauge",
    whenToShow: "Overall patient health score indicators, risk score meters, or vitals summary dial cards (e.g. 92 / 100 Stable).",
    recipe: [
        `White card (\`border: 1px solid ${T.border}; border-radius: 13px; padding: 14px; text-align: center;\`) with complete semi-circular SVG (NEVER write \`/* SVG gauge */\`):`,
        `\`<svg width="120" height="68" viewBox="0 0 120 68"><path d="M12 60 A48 48 0 0 1 108 60" fill="none" stroke="${T.border}" stroke-width="10" stroke-linecap="round"/><path d="M12 60 A48 48 0 0 1 103 38" fill="none" stroke="${T.accentCrimson}" stroke-width="10" stroke-linecap="round"/></svg>\` above bold \`92 / 100\` and \`Stable · Normal Range\`.`,
    ].join(" "),
};
