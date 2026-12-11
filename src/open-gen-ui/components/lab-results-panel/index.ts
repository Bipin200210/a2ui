import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Recent Laboratory Panel table displaying Test Name, Result, Reference Range, and Status pills.
 */
export const labResultsPanelSpec: OpenGenUiComponentSpec = {
    id: "lab-results-panel",
    name: "Recent Laboratory Panel",
    whenToShow: "Lab panels, blood test summaries (HbA1c, Lipid Panel, CBC, Vitamin D3), or diagnostic lab tables with reference ranges.",
    recipe: [
        `White card (\`border: 1px solid ${T.border}; border-radius: 13px; padding: 14px;\`) with working filter buttons (\`All\`, \`Normal\`, \`Borderline\`, active \`${T.accentCrimson}\`) and complete 3–4 realistic rows (e.g. \`HbA1c | 5.6% | < 5.7% | Normal\`, \`Triglycerides | 162 mg/dL | < 150 mg/dL | Borderline\`) — NEVER write placeholder text like \`Lab Test 1 | Result 1\`.`,
    ].join(" "),
};
