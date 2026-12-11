import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Interactive Clinical Assistant Summary & Quick-Action Pill Panel.
 */
export const assistantQuickActionsSpec: OpenGenUiComponentSpec = {
    id: "assistant-quick-actions",
    name: "Clinical Assistant Summary & Quick Actions",
    whenToShow: "Combined dashboard overview cards that highlight an executive clinical takeaway paired with clickable section/filter action pills.",
    recipe: [
        `Card with solid crimson header bar (\`background: ${T.accentCrimson}; color: ${T.surfaceWhite}; padding: 11px 14px; border-radius: 12px 12px 0 0;\`) featuring a rounded white inline \`<svg>\` clinical icon + title.`,
        `Body displays concise summary callout boxes (\`background: ${T.headerMutedBg}; border-radius: 10px; padding: 10px 12px;\`) and outlined crimson quick-action pill buttons (\`border: 1px solid ${T.roseBorder}; color: ${T.accentCrimson};\`) that switch visible views or filter panels inside the sandbox.`,
    ].join(" "),
};
