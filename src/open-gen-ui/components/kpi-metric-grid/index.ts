import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Clinical KPI Metric Grid supporting sparkline, status badge, range bar,
 * circular SVG donut ring, and goal progress bar KPI cards.
 */
export const kpiMetricGridSpec: OpenGenUiComponentSpec = {
    id: "kpi-metric-grid",
    name: "Clinical KPI Metric Grid",
    whenToShow: "KPI dashboards, outpatient volume summaries (Total Patients, Active Visits, Completed Visits), daily metrics, adherence rates, or headline clinical counts.",
    recipe: [
        "CSS grid (`grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px;`) with `#FFF1F2` -> `#FFFFFF` gradient cards (`1px solid #FECDD3; border-radius: 13px; padding: 12px 14px;`). ALWAYS include real numeric values (never omit numbers or write `/* ... */` comments):",
        `1) Sparkline KPI: \`72 bpm\` + \`<svg width="64" height="22" viewBox="0 0 64 22"><polyline fill="none" stroke="${T.accentCrimson}" stroke-width="2" points="2,18 14,12 26,15 38,7 50,10 62,4"/></svg>\`.`,
        "2) Status KPI: `118/76 mmHg` + green `Optimal` badge.",
        `3) Range bar KPI: \`94 mg/dL\` + \`<div style="height:6px;background:${T.roseBorder};border-radius:99px"><div style="width:62%;height:100%;background:${T.accentCrimson};border-radius:99px"></div></div>\`.`,
        `4) Donut ring KPI: \`94%\` + \`<svg width="42" height="42" viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="none" stroke="${T.roseBorder}" stroke-width="5"/><circle cx="22" cy="22" r="17" fill="none" stroke="${T.accentCrimson}" stroke-width="5" stroke-dasharray="100 107" stroke-linecap="round" transform="rotate(-90 22 22)"/></svg>\`.`,
        `5) Goal bar KPI: \`8,420 / 10,000\` + \`<div style="height:6px;background:${T.border};border-radius:99px"><div style="width:84%;height:100%;background:${T.accentCrimson};border-radius:99px"></div></div>\`.`,
    ].join(" "),
};
