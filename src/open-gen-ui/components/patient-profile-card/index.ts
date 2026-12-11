import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Patient Profile Card with crimson top accent bar, inline SVG portrait avatar,
 * status badge, demographics metadata, and bottom vital summary strip.
 */
export const patientProfileCardSpec: OpenGenUiComponentSpec = {
    id: "patient-profile-card",
    name: "Patient Profile Card (with SVG Portrait/Avatar Image)",
    whenToShow: "Patient card requests, patient demographic retrievals, active patient profiles, or sample patient card requests (including requests asking for an image/avatar).",
    recipe: [
        `White card (\`border: 1px solid ${T.border}; border-top: 4px solid ${T.accentCrimson}; border-radius: 13px; background: ${T.surfaceWhite}; padding: 14px;\`).`,
        `MUST embed this complete avatar SVG (\`48x48\`): \`<svg width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="${T.softRose}"/><circle cx="24" cy="18" r="8" fill="${T.accentCrimson}"/><path d="M10 40c2-7 8-11 14-11s12 4 14 11" fill="${T.accentCrimson}"/></svg>\`.`,
        "Render real patient/context fields (or complete synthetic sample values like `Sarah Jenkins, 42`, `Female · O+`, `ID: #PX-88421`, `Allergy: Penicillin`, `Active Care` badge) plus bottom vitals strip — NEVER output literal field templates like `Patient Name, Age, Gender, Health ID`.",
    ].join(" "),
};
