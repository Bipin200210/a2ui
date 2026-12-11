import { LUVELO_OPEN_GEN_UI_TOKENS as T } from "../../tokens.ts";
import type { OpenGenUiComponentSpec } from "../../types.ts";

/**
 * Vitals Telemetry Grid for blood pressure, heart rate, temperature, SpO2, and BMI cards.
 */
export const vitalsMonitorGridSpec: OpenGenUiComponentSpec = {
    id: "vitals-monitor-grid",
    name: "Vitals Telemetry Grid",
    whenToShow: "Vitals summaries, clinical measurement panels, or visit vital checks (BP, Heart Rate, Temperature, Oxygen Saturation).",
    recipe: [
        `Compact 2x2 or \`auto-fit\` vitals card grid (\`border: 1px solid ${T.border}; border-radius: 12px; background: ${T.surfaceAlt}; padding: 12px;\`).`,
        `Include inline \`<svg>\` vital icon (\`${T.accentCrimson}\`), measurement label (\`${T.mutedSlate}\`), bold numeric reading (\`20px\`, \`tabular-nums\`, \`${T.ink}\`) with unit, and clinical range pill (\`Normal\` in \`${T.infoBg}\`/\`${T.infoText}\`, \`Elevated\`/\`Fever\` in \`${T.warningBg}\`/\`${T.warningText}\`).`,
    ].join(" "),
};
