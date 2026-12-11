import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * HIV Care & ART Regimen Status Panel with privacy-conscious summary metrics.
 */
export const hivCareSummarySpec: OpenGenUiComponentSpec = {
    id: "hiv-care-summary",
    name: "HIV Care & ART Status Card",
    whenToShow: "HIV clinical status details, ART regimen adherence, viral load/CD4 indicators, or longitudinal care summaries.",
    recipe: [
        `Clean clinical panel (\`border: 1px solid ${T.border}; border-top: 4px solid ${T.accentCrimson}; border-radius: 13px; padding: 14px; background: ${T.surfaceWhite};\`) with key clinical status pill, structured ART/care key-value rows, and follow-up indicator cards.`,
        `Represent missing or undocumented fields explicitly as \`Not documented\` (\`${T.surfaceSoft}\`/\`${T.mutedSlate}\` pill) without inferring negative findings.`,
    ].join(" "),
};
