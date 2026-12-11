/**
 * Specification for a Luvelo business-domain Open Generative UI component blueprint.
 * Used to compose `openGenerativeUI.designSkill` and agent routing instructions for `generateSandboxedUi`.
 */
export interface OpenGenUiComponentSpec {
    /** Stable kebab-case component identifier. */
    id: string;
    /** Human-readable component name. */
    name: string;
    /** Business workflows and user prompts that should trigger this component. */
    whenToShow: string;
    /** Exact layout, styling, SVG/image, and interaction recipe inside `generateSandboxedUi`. */
    recipe: string;
}
