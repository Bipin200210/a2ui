import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Surgical & Procedure History Card with timeline badges and expandable notes.
 */
export const surgeryHistoryCardSpec: OpenGenUiComponentSpec = {
    id: "surgery-history-card",
    name: "Surgery & Procedure History Card",
    whenToShow: "Surgical history records, prior procedures, operative dates, or post-procedure follow-up summaries.",
    recipe: [
        `Structured list of procedure cards (\`border: 1px solid ${T.border}; border-radius: 12px; background: ${T.surfaceAlt}; padding: 13px;\`) with inline \`<svg>\` procedure icon (\`${T.accentCrimson}\`).`,
        `Show procedure name (\`14px\` bold \`${T.ink}\`), date chip (\`${T.softRose}\`/\`${T.accentCrimson}\`), surgeon/facility line, and a working expandable notes button in \`jsFunctions\`.`,
    ].join(" "),
};
