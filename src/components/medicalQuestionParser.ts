export type MedicalSectionType = "normal" | "caution";

export interface MedicalSection {
    type: MedicalSectionType;
    content: string;
}

function cleanMarkdownText(value: string): string {
    return value.replace(/^#{1,6}\s+/, "").replace(/\*\*/g, "").replace(/__/g, "").trim();
}

function getHeading(line: string): string | null {
    const trimmed = line.trim();
    const markdownHeading = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (markdownHeading) return cleanMarkdownText(markdownHeading[1]);
    const boldHeading = trimmed.match(/^\*\*(.+?)\*\*:?\s*$/);
    return boldHeading ? cleanMarkdownText(boldHeading[1]) : null;
}

function isCautionHeading(heading: string): boolean {
    return /when to seek|when to see|when to get checked|seek medical|medical attention|consult a doctor|consult a healthcare|visit a doctor|see a doctor|warning signs|red flags|urgent care|when to consult|important precautions/i.test(heading);
}

function isDisclaimerHeading(heading: string): boolean {
    return /medical disclaimer|important disclaimer|ai disclaimer/i.test(heading);
}

/** Splits an AskMedicalQuestionAPI response into a normalized title and caution/body sections. */
export function parseMedicalResponse(rawContent: string): { title: string; sections: MedicalSection[] } {
    const lines = rawContent.replace(/\r\n/g, "\n").split("\n").filter((line) => {
        const normalized = line.trim().replace(/[*_#]/g, "").trim();
        return !/^API\s*Name\s*:\s*MedicalQuestion\s*$/i.test(normalized);
    });
    let title = "Medical Guidance";
    const firstIndex = lines.findIndex((line) => line.trim().length > 0);
    if (firstIndex !== -1) {
        const firstHeading = getHeading(lines[firstIndex]);
        if (firstHeading && !isCautionHeading(firstHeading) && !isDisclaimerHeading(firstHeading)) {
            title = firstHeading;
            lines.splice(firstIndex, 1);
        }
    }

    const sections: MedicalSection[] = [];
    let currentLines: string[] = [];
    let currentType: MedicalSectionType = "normal";
    let inFence = false;

    function flushSection() {
        const text = currentLines.join("\n").trim();
        if (text) sections.push({ type: currentType, content: text });
        currentLines = [];
    }

    for (const line of lines) {
        if (/^\s*```/.test(line)) {
            inFence = !inFence;
            currentLines.push(line);
            continue;
        }
        const heading = inFence ? null : getHeading(line);
        if (heading && isCautionHeading(heading)) {
            flushSection();
            currentType = "caution";
        } else if (heading && currentType === "caution") {
            flushSection();
            currentType = "normal";
        }
        // Keep agent-provided clinical warnings/disclaimers intact.
        currentLines.push(line);
    }
    flushSection();
    return { title, sections };
}
