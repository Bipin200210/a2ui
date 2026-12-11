import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Allergy & Clinical Risk Alert Banner highlighting documented drug/environmental sensitivities.
 */
export const allergyAlertBannerSpec: OpenGenUiComponentSpec = {
    id: "allergy-alert-banner",
    name: "Allergy & Clinical Risk Alert Banner",
    whenToShow: "Highlighting documented patient allergies (such as Penicillin), active chief complaints, or safety precautions alongside a patient summary.",
    recipe: [
        `High-visibility alert strip (\`border: 1px solid ${T.warningBorder}; border-left: 4px solid ${T.accentCrimson}; background: ${T.warningBg}; border-radius: 12px; padding: 12px 14px;\`).`,
        `Pair an inline \`<svg>\` warning shield icon (\`${T.accentCrimson}\`) with clear allergen pill badges (\`${T.surfaceWhite}\` pill with \`${T.warningText}\` border/text), documented complaints, and an interactive acknowledge/details toggle if helpful.`,
    ].join(" "),
};
