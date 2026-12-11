import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Interactive Multi-Record Comparison Matrix for comparing medications, visits, or patients.
 */
export const clinicalComparisonMatrixSpec: OpenGenUiComponentSpec = {
    id: "clinical-comparison-matrix",
    name: "Interactive Clinical Comparison Matrix",
    whenToShow: "Side-by-side comparison requests across multiple records, visits, medications, lab panels, or outpatient cohorts.",
    recipe: [
        `Responsive comparison container (\`border: 1px solid ${T.border}; border-radius: 13px; background: ${T.surfaceWhite}; padding: 14px;\`) with category switcher tabs (\`${T.accentCrimson}\` active tab), highlight-differences toggle button, and horizontally scrollable comparison table.`,
        "Bind tab switches, row highlight filters, and expandable detail drawers in `jsFunctions` + `jsExpressions[0]`.",
    ].join(" "),
};
