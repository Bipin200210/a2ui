import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Interactive Medication & Regimen Table with search filtering and column sorting.
 */
export const medicationTableSpec: OpenGenUiComponentSpec = {
    id: "medication-table",
    name: "Interactive Medication & Regimen Table",
    whenToShow: "Medication lists, treatment regimen details, or sortable medication comparison tables.",
    recipe: [
        `Container card (\`border: 1px solid ${T.border}; border-radius: 13px; background: ${T.surfaceWhite}; padding: 14px;\`) with live search input and horizontal scroll wrapper (\`overflow-x: auto\`).`,
        `Table header \`${T.headerMutedBg}\` with clickable sort buttons (\`${T.accentCrimson}\` active sort indicator) on column headers (\`Name\`, \`Dosage\`, \`Frequency\`, \`Status\`) and striped \`${T.surfaceAlt}\` rows.`,
        "Implement real array sorting/filtering and DOM re-render inside `jsFunctions`, initialized directly in `jsExpressions[0]` (no placeholder comments).",
    ].join(" "),
};
