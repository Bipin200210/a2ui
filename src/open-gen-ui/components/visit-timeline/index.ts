import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Horizontal Alternating Linear Timeline with numbered double-ring nodes (`01`, `02`, ...)
 * along a segmented `#BE1230` pill track and alternating top/bottom dates & clinical details.
 */
export const visitTimelineSpec: OpenGenUiComponentSpec = {
    id: "visit-timeline",
    name: "Outpatient Visit Timeline",
    whenToShow: "Patient visit history, chronological outpatient encounter logs, milestones, or follow-up timelines.",
    recipe: [
        `Horizontal alternating linear timeline card (\`.lv-tl-card\`) with centered title (\`.lv-tl-title\`) and horizontally scrollable 3-band grid (\`.lv-tl-scroll\` -> \`.lv-tl-row\`):`,
        `each milestone (\`.lv-tl-step\`) has top half (\`.lv-tl-half\`), center pill track (\`.lv-tl-bar-wrap\` with segmented \`.lv-tl-bar\` in \`${T.accentCrimson}\` crimson tones and double-ring numbered \`.lv-tl-node\` -> \`.lv-tl-node-inner\` badge \`01\`, \`02\`, \`03\`...), and bottom half (\`.lv-tl-half.bottom\`).`,
        "Connect items with vertical stems (`.lv-tl-stem`, `.has-cap` for small square endcap): odd steps (01, 03, 05) place `.lv-tl-date` on top and Title + concise clinical summary on bottom; even steps (02, 04) place Title + concise clinical summary on top and `.lv-tl-date` on bottom (never Lorem ipsum).",
        "Clicking a `.lv-tl-node` or step toggles its `.visit-note` block cleanly via `toggleNote(el)` defined in `jsFunctions`.",
    ].join(" "),
};
