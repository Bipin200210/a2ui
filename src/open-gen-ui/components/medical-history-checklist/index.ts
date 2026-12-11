import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Chronic Conditions & Medical History Checklist with status filter pills.
 */
export const medicalHistoryChecklistSpec: OpenGenUiComponentSpec = {
    id: "medical-history-checklist",
    name: "Medical History & Conditions Checklist",
    whenToShow: "Medical history records, chronic condition screenings (Diabetes, Hypertension, Asthma, TB, Cancer), or condition checklists.",
    recipe: [
        `Card (\`border: 1px solid ${T.border}; border-radius: 13px; background: ${T.surfaceWhite}; padding: 14px;\`) with filter pills (\`All\`, \`Yes\`, \`No\`, \`Not documented\`, active \`${T.accentCrimson}\`) and condition rows.`,
        "Each row MUST include `<button type='button' class='detail-btn' onclick='toggleDetail(this)'>Details</button>` and a hidden `<div class='cond-detail' style='display:none;margin-top:6px'>Specific screening date and clinical finding...</div>`, with `function toggleDetail(btn){ var d=btn.parentElement.querySelector('.cond-detail'); if(!d)return; var open=d.style.display==='none'; d.style.display=open?'block':'none'; btn.textContent=open?'Hide Details':'Details'; }` inside `jsFunctions` (NEVER leave handlers empty or print `/* Details for ... */`).",
    ].join(" "),
};
