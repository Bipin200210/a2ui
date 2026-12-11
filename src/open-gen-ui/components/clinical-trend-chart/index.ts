import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Interactive Clinical Trend & Area Chart with optional target-range band and callout labels.
 */
export const clinicalTrendChartSpec: OpenGenUiComponentSpec = {
    id: "clinical-trend-chart",
    name: "Clinical Trend & Analytics Chart",
    whenToShow: "Interactive charts, 7-day glucose/vitals trends, target-band graphs, outpatient volume trends, or visual clinical analytics.",
    recipe: [
        `White card (\`border: 1px solid ${T.border}; border-radius: 13px; padding: 14px;\`) with title and complete inline SVG chart (NEVER write \`/* SVG chart */\`):`,
        `\`<svg viewBox="0 0 320 110" width="100%" height="110"><rect x="24" y="22" width="286" height="52" fill="${T.accentCrimsonBand}"/><polyline fill="none" stroke="${T.accentCrimson}" stroke-width="2.5" points="32,72 78,56 124,74 170,38 216,64 262,44 300,58"/><circle cx="170" cy="38" r="4" fill="${T.accentCrimson}"/></svg>\` with X-axis day labels and clickable series/day toggle.`,
    ].join(" "),
};
