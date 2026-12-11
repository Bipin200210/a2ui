import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Active Prescriptions & Dose Schedule card with interactive Taken/Pending toggle pills.
 */
export const prescriptionScheduleCardSpec: OpenGenUiComponentSpec = {
    id: "prescription-schedule-card",
    name: "Active Prescriptions & Dose Schedule",
    whenToShow: "Daily prescription schedules, dose adherence checklists (Metformin, Lisinopril, Atorvastatin), or medication timing summaries.",
    recipe: [
        `White card (\`border: 1px solid ${T.border}; border-radius: 13px; padding: 14px;\`) listing 2–4 real medication rows (e.g. \`Metformin 500mg — Oral, twice daily\`, \`Lisinopril 10mg — Oral, once daily\`) — NEVER write \`/* Taken/Pending toggles */\`.`,
        `Each row ends with a clickable button \`<button type="button" class="rx-toggle">Taken</button>\` styled with \`${T.softRose}\`/\`${T.accentCrimson}\` that toggles between \`Taken\` and \`Pending\` in \`jsFunctions\`.`,
    ].join(" "),
};
