import { LUVELO_A2UI_CATALOG_ID, LUVELO_A2UI_COMPONENT_NAMES } from "./definitions.ts";

/**
 * Parses the agent's plain-text A2UI envelope:
 * {"api_name":"…","text_fallback":"…","a2ui_operations":[{createSurface…},{updateComponents…}]}
 */

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});

export interface A2UIEnvelope {
    apiName: string;
    textFallback: string;
    surfaceId: string;
    operations: Obj[];
}

const KNOWN = new Set(LUVELO_A2UI_COMPONENT_NAMES);

function stripFence(text: string) {
    return text.trim().replace(/^```(?:json|a2ui)?\s*\n?/i, "").replace(/\n?```\s*$/, "").trim();
}

/**
 * Repairs the bracket mistakes LLMs make in long JSON: a closer that does not
 * match the open container (e.g. `}` where `]` was due), stray extra closers,
 * missing closers at the end, and trailing commas. Strings are left untouched.
 */
export function repairJson(text: string): string {
    const out: string[] = [];
    const stack: string[] = [];
    let inString = false;
    let escaped = false;
    // Closing a container drops a trailing comma (and the spaces after it).
    const close = (closer: string) => {
        let i = out.length - 1;
        while (i >= 0 && /\s/.test(out[i])) i--;
        if (i >= 0 && out[i] === ",") out.splice(i, 1);
        out.push(closer);
    };
    for (const ch of text) {
        if (inString) {
            out.push(ch);
            if (escaped) escaped = false;
            else if (ch === "\\") escaped = true;
            else if (ch === '"') inString = false;
            continue;
        }
        if (ch === '"') {
            inString = true;
            out.push(ch);
        } else if (ch === "{" || ch === "[") {
            stack.push(ch === "{" ? "}" : "]");
            out.push(ch);
        } else if (ch === "}" || ch === "]") {
            if (!stack.includes(ch)) continue; // stray closer: drop it
            while (stack.length && stack[stack.length - 1] !== ch) close(stack.pop()!);
            stack.pop();
            close(ch);
        } else {
            out.push(ch);
        }
    }
    if (inString) out.push('"');
    while (stack.length) close(stack.pop()!);
    return out.join("");
}

function parseLenient(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        try {
            return JSON.parse(repairJson(text));
        } catch {
            return undefined;
        }
    }
}

/** True when the text is (or tries to be) an A2UI envelope, even a broken one. */
export function looksLikeA2UIEnvelope(content: unknown): boolean {
    if (typeof content !== "string") return false;
    const text = stripFence(content);
    return text.startsWith("{") && text.includes("a2ui_operations");
}

/**
 * Plain text to show when an envelope cannot be drawn, so raw JSON never
 * reaches the user.
 */
export function readA2UIFallbackText(content: unknown): string {
    const text = typeof content === "string" ? stripFence(content) : "";
    const data = asObj(parseLenient(text));
    if (typeof data.text_fallback === "string" && data.text_fallback.trim()) return data.text_fallback.trim();
    const match = /"text_fallback"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(text);
    if (match) {
        try {
            const value = JSON.parse('"' + match[1] + '"') as string;
            if (value.trim()) return value.trim();
        } catch {
            /* ignore */
        }
    }
    return "I couldn't display this view. Please ask again.";
}

/** Returns the parsed envelope, or null when the text is not a usable A2UI reply. */
export function readA2UIEnvelope(content: unknown): A2UIEnvelope | null {
    if (typeof content !== "string" || content.length > 200_000) return null;
    const text = stripFence(content);
    if (!text.startsWith("{") || !text.includes("a2ui_operations")) return null;
    const data = asObj(parseLenient(text));
    const ops = data.a2ui_operations;
    if (!Array.isArray(ops) || ops.length === 0) return null;

    let surfaceId = "";
    let components: Obj[] | null = null;
    for (const op of ops.map(asObj)) {
        const create = asObj(op.createSurface);
        const update = asObj(op.updateComponents);
        if (typeof create.surfaceId === "string") surfaceId ||= create.surfaceId;
        if (Array.isArray(update.components)) {
            surfaceId ||= typeof update.surfaceId === "string" ? update.surfaceId : "";
            components = update.components.map(asObj);
        }
    }
    if (!components?.length) return null;
    surfaceId ||= "s1";

    // Every component must be one of ours, and a root must exist.
    const ids = new Set<string>();
    for (const c of components) {
        if (typeof c.id !== "string" || !c.id || typeof c.component !== "string" || !KNOWN.has(c.component)) return null;
        ids.add(c.id);
    }
    if (!ids.has("root")) {
        if (components.length === 1) components[0] = { ...components[0], id: "root" };
        else components = [{ id: "root", component: "Column", children: components.map((c) => c.id) }, ...components];
    }

    return {
        apiName: typeof data.api_name === "string" ? data.api_name : "",
        textFallback: typeof data.text_fallback === "string" ? data.text_fallback : "",
        surfaceId,
        operations: [
            // Force our catalog, whatever catalogId the agent wrote.
            { version: "v0.9", createSurface: { surfaceId, catalogId: LUVELO_A2UI_CATALOG_ID } },
            { version: "v0.9", updateComponents: { surfaceId, components } },
        ],
    };
}

