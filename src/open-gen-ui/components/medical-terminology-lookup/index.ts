import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Medical Terminology Insights & Searchable Symptom Lookup cards.
 */
export const medicalTerminologyLookupSpec: OpenGenUiComponentSpec = {
    id: "medical-terminology-lookup",
    name: "Medical Terminology & Symptom Lookup",
    whenToShow: "Interactive symptom/term lookup browsers, clinical definition cards (HbA1c, Tachycardia, Hypoglycemia), or searchable reference glossaries inside a dashboard.",
    recipe: [
        `Include a crimson-top-accented definitions list card (\`border-top: 4px solid ${T.accentCrimson};\`) AND/OR a live search bar (\`<input type='search'>\`) filtering compact horizontal definition cards in \`jsFunctions\` + \`jsExpressions[0]\`.`,
        `Each mini definition card (\`background: ${T.surfaceAlt}; border: 1px solid ${T.border}; border-radius: 10px; padding: 10px;\`) renders bold term title (\`${T.ink}\`) + 2–3 line concise summary from supplied context.`,
    ].join(" "),
};
