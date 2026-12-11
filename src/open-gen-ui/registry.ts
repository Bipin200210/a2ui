import { allergyAlertBannerSpec } from "./components/allergy-alert-banner/index.ts";
import { assistantQuickActionsSpec } from "./components/assistant-quick-actions/index.ts";
import { clinicalComparisonMatrixSpec } from "./components/clinical-comparison-matrix/index.ts";
import { clinicalTrendChartSpec } from "./components/clinical-trend-chart/index.ts";
import { healthScoreGaugeSpec } from "./components/health-score-gauge/index.ts";
import { hivCareSummarySpec } from "./components/hiv-care-summary/index.ts";
import { kpiMetricGridSpec } from "./components/kpi-metric-grid/index.ts";
import { labResultsPanelSpec } from "./components/lab-results-panel/index.ts";
import { medicalHistoryChecklistSpec } from "./components/medical-history-checklist/index.ts";
import { medicalTerminologyLookupSpec } from "./components/medical-terminology-lookup/index.ts";
import { medicationTableSpec } from "./components/medication-table/index.ts";
import { outpatientCheckinPassSpec } from "./components/outpatient-checkin-pass/index.ts";
import { patientProfileCardSpec } from "./components/patient-profile-card/index.ts";
import { prescriptionScheduleCardSpec } from "./components/prescription-schedule-card/index.ts";
import { surgeryHistoryCardSpec } from "./components/surgery-history-card/index.ts";
import { visitTimelineSpec } from "./components/visit-timeline/index.ts";
import { vitalsMonitorGridSpec } from "./components/vitals-monitor-grid/index.ts";
import { LUVELO_OPEN_GEN_UI_TOKENS, LUVELO_SANDBOX_BASE_CSS_RULES } from "./tokens.ts";
import type { OpenGenUiComponentSpec } from "./types.ts";

/**
 * Complete catalog of 17 Luvelo Open Generative UI component specs rendered via `generateSandboxedUi`.
 * Adding or adjusting a folder in `src/open-gen-ui/components/` automatically updates the
 * `openGenerativeUI.designSkill` context sent to CopilotKit Cloud.
 */
export const LUVELO_OPEN_GEN_UI_COMPONENTS: readonly OpenGenUiComponentSpec[] = [
    patientProfileCardSpec,
    kpiMetricGridSpec,
    vitalsMonitorGridSpec,
    medicationTableSpec,
    prescriptionScheduleCardSpec,
    allergyAlertBannerSpec,
    visitTimelineSpec,
    clinicalTrendChartSpec,
    healthScoreGaugeSpec,
    labResultsPanelSpec,
    medicalHistoryChecklistSpec,
    medicalTerminologyLookupSpec,
    surgeryHistoryCardSpec,
    hivCareSummarySpec,
    outpatientCheckinPassSpec,
    assistantQuickActionsSpec,
    clinicalComparisonMatrixSpec,
];

/** Builds the formatted `designSkill` text passed to `<CopilotKitProvider openGenerativeUI={{ designSkill }} />`. */
export function buildLuveloOpenGenUiDesignSkill(): string {
    const componentLines = LUVELO_OPEN_GEN_UI_COMPONENTS.map(
        (component, index) =>
            `${index + 1}. **${component.name}** (\`${component.id}\`)\n   - When to show: ${component.whenToShow}\n   - Design: ${component.recipe}`
    );

    return [
        "When generating UI with `generateSandboxedUi`, follow the Luvelo Clinical Design System and select from these component specs:",
        "",
        "### BASE TYPOGRAPHY & SANDBOX RESET (REQUIRED ON EVERY RESPONSE)",
        "- Because the UI renders inside an isolated `about:srcdoc` iframe, ALWAYS set base CSS rules:",
        `  \`${LUVELO_SANDBOX_BASE_CSS_RULES}\``,
        `- Palette tokens: crimson accent \`${LUVELO_OPEN_GEN_UI_TOKENS.accentCrimson}\` (hover \`${LUVELO_OPEN_GEN_UI_TOKENS.accentCrimsonHover}\`), soft rose \`${LUVELO_OPEN_GEN_UI_TOKENS.softRose}\`, rose border \`${LUVELO_OPEN_GEN_UI_TOKENS.roseBorder}\`, dark ink \`${LUVELO_OPEN_GEN_UI_TOKENS.ink}\`, secondary slate \`${LUVELO_OPEN_GEN_UI_TOKENS.mutedSlate}\`, border \`${LUVELO_OPEN_GEN_UI_TOKENS.border}\`, card surface \`${LUVELO_OPEN_GEN_UI_TOKENS.surfaceWhite}\`, soft surface \`${LUVELO_OPEN_GEN_UI_TOKENS.surfaceSoft}\`.`,
        "",
        "### LUVELO BUSINESS UI COMPONENTS (SELECT & COMPOSE BY USER INTENT)",
        ...componentLines,
        "",
        "### INTERACTIVITY & EXECUTION CONTRACT",
        "- Put reusable helper functions (including `initUi()`) in `jsFunctions` and call `initUi()` in `jsExpressions[0]`. Never wait for `DOMContentLoaded` or `window.onload`.",
        "- Never emit placeholder comments like `<!-- Avatar SVG -->` or `/* Initialization logic */`; always write full inline `<svg>` geometry and complete working JS handlers.",
        "- Always invoke `generateSandboxedUi` via tool call; never output raw `{\"initialHeight\":...}` or `{\"css\":...,\"html\":...}` JSON as plain chat text.",
        "- Never use `localStorage`, `sessionStorage`, `document.cookie`, `fetch` to same-origin URLs, or placeholder relative image filenames.",
        "- Every visible button, tab, search box, toggle pill, or sortable column header must visibly update the DOM when clicked.",
    ].join("\n");
}
