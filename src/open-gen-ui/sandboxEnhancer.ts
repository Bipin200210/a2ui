import { LUVELO_OPEN_GEN_UI_TOKENS as T, LUVELO_SANDBOX_BASE_CSS_RULES } from "./tokens.ts";

/**
 * Strongly typed Open Generative UI activity content shape matching CopilotKit's
 * `OpenGenerativeUIContentSchema`.
 */
export interface LuveloOpenGenerativeUIContent {
    initialHeight?: number;
    generating?: boolean;
    css?: string;
    cssComplete?: boolean;
    html?: string[];
    htmlComplete?: boolean;
    jsFunctions?: string;
    jsFunctionsComplete?: boolean;
    jsExpressions?: string[];
    jsExpressionsComplete?: boolean;
}

/**
 * Default Luvelo stylesheet prepended before agent-generated CSS inside the sandboxed
 * `about:srcdoc` iframe so native elements (`button`, `table`, `input`, headings) render
 * with `#BE1230` clinical styling and empty `<svg>` placeholders collapse cleanly.
 */
export const LUVELO_SANDBOX_DEFAULT_CSS = [
    LUVELO_SANDBOX_BASE_CSS_RULES,
    "svg:empty { display: none; }",
    `h1, h2, h3, h4 { margin: 0 0 8px; color: ${T.ink}; font-weight: 700; line-height: 1.3; }`,
    "h2 { font-size: 16px; } h3 { font-size: 14px; }",
    `p { margin: 0 0 8px; color: ${T.ink}; }`,
    `button { font: inherit; font-size: 12px; font-weight: 600; color: ${T.accentCrimson}; background: ${T.softRose}; border: 1px solid ${T.roseBorder}; border-radius: 999px; padding: 5px 12px; cursor: pointer; transition: background 150ms, border-color 150ms; }`,
    `button:hover { background: ${T.roseBorder}; border-color: ${T.accentCrimson}; }`,
    `input[type="search"], input[type="text"] { font: inherit; font-size: 12px; padding: 6px 10px; border: 1px solid ${T.border}; border-radius: 8px; background: ${T.surfaceWhite}; color: ${T.ink}; width: 100%; max-width: 280px; }`,
    `input:focus { outline: 2px solid ${T.accentCrimson}; outline-offset: 1px; }`,
    `table { width: 100%; border-collapse: collapse; font-size: 12px; background: ${T.surfaceWhite}; border: 1px solid ${T.border}; border-radius: 8px; overflow: hidden; }`,
    `th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid ${T.divider}; }`,
    `th { background: ${T.headerMutedBg}; color: ${T.badgeSlateText}; font-weight: 700; }`,
    `tbody tr:nth-child(even) { background: ${T.surfaceAlt}; }`,
    "ul { margin: 6px 0; padding-left: 18px; } li { margin-bottom: 6px; }",
    `.lv-tl-card { background: ${T.surfaceWhite}; border: 1px solid ${T.border}; border-radius: 12px; padding: 14px; }`,
    `.lv-tl-title { text-align: center; font-size: 16px; font-weight: 700; color: ${T.ink}; margin: 0 0 14px; }`,
    `.lv-tl-scroll { overflow-x: auto; padding: 6px 4px 10px; }`,
    `.lv-tl-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(145px, 1fr); align-items: stretch; min-width: max-content; width: 100%; }`,
    `.lv-tl-step { display: grid; grid-template-rows: 1fr 48px 1fr; text-align: center; min-width: 145px; padding: 0 4px; --tl-accent: ${T.accentCrimson}; }`,
    `.lv-tl-step:nth-child(5n+2) { --tl-accent: ${T.accentCrimsonHover}; }`,
    `.lv-tl-step:nth-child(5n+3) { --tl-accent: #E11D48; }`,
    `.lv-tl-step:nth-child(5n+4) { --tl-accent: #881337; }`,
    `.lv-tl-step:nth-child(5n+5) { --tl-accent: #D92647; }`,
    `.lv-tl-half { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; padding: 0 6px; }`,
    `.lv-tl-half.bottom { justify-content: flex-start; }`,
    `.lv-tl-date { font-size: 17px; font-weight: 800; color: var(--tl-accent); font-variant-numeric: tabular-nums; padding: 4px 0; }`,
    `.lv-tl-stem { position: relative; width: 1.5px; height: 22px; background: var(--tl-accent); color: var(--tl-accent); flex: 0 0 auto; }`,
    `.lv-tl-stem.has-cap::after { content: ""; position: absolute; left: 50%; transform: translateX(-50%); width: 6px; height: 6px; border: 1.5px solid currentColor; background: ${T.surfaceWhite}; box-sizing: border-box; }`,
    `.lv-tl-half:not(.bottom) .lv-tl-stem.has-cap::after { top: -6px; }`,
    `.lv-tl-half.bottom .lv-tl-stem.has-cap::after { bottom: -6px; }`,
    `.lv-tl-bar-wrap { position: relative; display: flex; align-items: center; justify-content: center; height: 48px; }`,
    `.lv-tl-bar { position: absolute; left: 0; right: 0; height: 14px; background: var(--tl-accent); opacity: 0.78; }`,
    `.lv-tl-step:first-child .lv-tl-bar { border-top-left-radius: 999px; border-bottom-left-radius: 999px; }`,
    `.lv-tl-step:last-child .lv-tl-bar { border-top-right-radius: 999px; border-bottom-right-radius: 999px; }`,
    `.lv-tl-node { position: relative; z-index: 2; width: 42px; height: 42px; border-radius: 50%; background: ${T.surfaceWhite}; border: 3px solid var(--tl-accent); padding: 3px; box-sizing: border-box; box-shadow: 0 3px 9px rgba(15,23,42,0.18); display: flex; align-items: center; justify-content: center; cursor: pointer; }`,
    `.lv-tl-node-inner { width: 100%; height: 100%; border-radius: 50%; border: 2px solid var(--tl-accent); box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; color: ${T.ink}; font-variant-numeric: tabular-nums; background: ${T.surfaceWhite}; }`,
].join(" ");

const EMPTY_COMMENT_SVG_RE = /<svg\b[^>]*>(?:\s|<!--[\s\S]*?-->)*<\/svg>/gi;

/** Removes empty or comment-only `<svg>` tags that would otherwise occupy a 300x150 default box. */
export function stripEmptyCommentSvgs(htmlChunk: string): string {
    return htmlChunk.replace(EMPTY_COMMENT_SVG_RE, "");
}

/**
 * Normalizes Open Generative UI `ACTIVITY_SNAPSHOT` content before forwarding to CopilotKit's
 * native `OpenGenerativeUIActivityRenderer` (`@jetbrains/websandbox` iframe).
 */
export function enhanceOpenGenerativeUiContent(
    content: LuveloOpenGenerativeUIContent
): LuveloOpenGenerativeUIContent {
    const baseCss = LUVELO_SANDBOX_DEFAULT_CSS;
    const mergedCss = content.css?.trim()
        ? `${baseCss}\n${content.css}`
        : baseCss;

    const cleanedHtml = Array.isArray(content.html)
        ? content.html.map((chunk: string) => stripEmptyCommentSvgs(chunk))
        : content.html;

    return {
        ...content,
        css: mergedCss,
        cssComplete: content.cssComplete ?? true,
        html: cleanedHtml,
    };
}
