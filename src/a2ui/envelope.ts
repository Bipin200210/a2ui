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

/** True when the value is an inline component object ({component: "…", …}). */
const isInline = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as Obj).component === "string";

const NAME_LABEL = /^(patient\s*)?(full\s*)?name$/i;
const PATIENT_LABEL = /\b(age|gender|sex|dob|date of birth|birth ?date|mrn|patient ?id|health ?id|blood|phone|address|nationality)\b/i;
const PHOTO_LABEL = /^(photo|avatar|image|picture|profile ?(photo|image|picture)?)( ?url)?$/i;

/**
 * Patient details always show as a Card with an avatar. A Card or KeyValue whose
 * rows look like a person's details (a name plus age/gender/DOB/MRN-style fields)
 * gets an avatar: the photo URL from a photo row if there is one, else initials.
 * A KeyValue like that becomes a Card titled with the patient's name.
 */
function asPatientCard(c: Obj): Obj | null {
    const isCard = c.component === "Card";
    if (isCard && c.avatar) return null; // agent already chose one
    const list = isCard ? c.rows : c.pairs;
    const rows = (Array.isArray(list) ? list : []).map(asObj).map((r) => ({
        label: String(r.label ?? "").trim(),
        value: r.value == null ? "" : String(r.value).trim(),
    }));
    const title = String(c.title ?? "").trim();
    const nameRow = rows.find((r) => NAME_LABEL.test(r.label) && r.value);
    const hasPatientField = rows.some((r) => PATIENT_LABEL.test(r.label));
    // A Card counts as a patient card with any patient-style field or a "patient" title;
    // a KeyValue needs a name row too, so other key/value data (e.g. HIV details) is untouched.
    const isPatient = isCard ? hasPatientField || /patient/i.test(title) : !!nameRow && hasPatientField;
    if (!isPatient) return null;

    const photoRow = rows.find((r) => PHOTO_LABEL.test(r.label) && /^(https?:\/\/|data:image\/)/i.test(r.value));
    const genericTitle = !title || /patient|details|profile|information|summary/i.test(title);
    const useNameAsTitle = !!nameRow && genericTitle;
    const card: Obj = {
        id: c.id,
        component: "Card",
        title: useNameAsTitle ? nameRow!.value : title || "Patient",
        // photo if the data has one; otherwise initials of the patient's name (or the title)
        avatar: photoRow?.value ?? nameRow?.value ?? "initials",
    };
    if (useNameAsTitle && title) card.subtitle = title;
    else if (typeof c.subtitle === "string") card.subtitle = c.subtitle;
    if (isCard) for (const k of ["tag", "body", "footer"]) if (c[k] !== undefined) card[k] = c[k];
    card.rows = rows.filter((r) => r !== photoRow && !(useNameAsTitle && r === nameRow));
    return card;
}

/**
 * Fixes the shapes agents commonly send that the catalog cannot draw:
 * - props wrapped in "props" ({id, component, props:{…}}) are flattened;
 * - Tabs / Accordion entries that nest content inline (child as an object, or a
 *   children/content/components list) get it hoisted out as separate
 *   components referenced by id; several become a Column;
 * - alternative keys (sections/panels/items/tabs, title/name/heading/label,
 *   content/description/text for body, pairs for rows) are mapped to the catalog's.
 */
export function normalizeComponents(input: Obj[]): Obj[] {
    const out: Obj[] = [];
    const used = new Set(input.map((c) => c.id).filter((id): id is string => typeof id === "string"));
    let n = 0;
    const freshId = (base: string) => {
        let id: string;
        do id = `${base}-${++n}`; while (used.has(id));
        used.add(id);
        return id;
    };
    const flatten = (c: Obj): Obj => {
        const inner = asObj(c.props);
        if (!Object.keys(inner).length) return c;
        const { props: _drop, ...rest } = c;
        void _drop;
        return { ...inner, ...rest };
    };
    /** Adds an inline component (and anything nested in it) and returns its id. */
    const hoist = (raw: Obj, base: string): string => {
        const c = flatten(raw);
        const id = typeof c.id === "string" && c.id && !out.some((o) => o.id === c.id) ? c.id : freshId(base);
        used.add(id);
        visit({ ...c, id });
        return id;
    };
    const visit = (raw: Obj) => {
        const c = flatten(raw);
        if (c.component === "Tabs" || c.component === "Accordion") {
            const isTabs = c.component === "Tabs";
            const key = isTabs ? "tabs" : "items";
            const list = [c.tabs, c.items, c.sections, c.panels].find(Array.isArray) ?? [];
            const entries = list.map(asObj).map((t, i) => {
                const name = String(t.label ?? t.heading ?? t.title ?? t.name ?? (isTabs ? `Tab ${i + 1}` : `Section ${i + 1}`));
                const entry: Obj = isTabs ? { label: name } : { heading: name };
                const text = [t.body, t.content, t.description, t.text].find((v) => typeof v === "string");
                if (typeof text === "string") entry.body = text;
                const rows = [t.rows, t.pairs].find(Array.isArray);
                if (rows) entry.rows = rows;
                if (!isTabs) {
                    if (t.tag && typeof t.tag === "object") entry.tag = t.tag;
                    if (typeof t.defaultOpen === "boolean") entry.defaultOpen = t.defaultOpen;
                }
                const childIds: string[] = [];
                for (const k of ["child", "children", "components", "content", "component"]) {
                    const v = t[k];
                    const vals = Array.isArray(v) ? v : [v];
                    for (const x of vals) {
                        if (isInline(x)) childIds.push(hoist(x, `${c.id}-${i}`));
                        else if (typeof x === "string" && x && (k === "child" || k === "children")) childIds.push(x);
                    }
                }
                if (childIds.length === 1) entry.child = childIds[0];
                else if (childIds.length > 1) {
                    const colId = freshId(`${c.id}-${i}-col`);
                    out.push({ id: colId, component: "Column", children: childIds });
                    entry.child = colId;
                }
                return entry;
            });
            const { tabs: _t, items: _i, sections: _s, panels: _p, ...rest } = c;
            void _t; void _i; void _s; void _p;
            out.push({ ...rest, [key]: entries });
            return;
        }
        if (c.component === "Card" || c.component === "KeyValue") {
            const patient = asPatientCard(c);
            if (patient) {
                out.push(patient);
                return;
            }
        }
        if (c.component === "Column" && Array.isArray(c.children)) {
            const children = c.children.map((v, i) => (isInline(v) ? hoist(v, `${c.id}-c${i}`) : v));
            out.push({ ...c, children });
            return;
        }
        out.push(c);
    };
    for (const c of input) visit(c);
    return out;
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

    components = normalizeComponents(components);

    // Every component must be one of ours, and a root must exist.
    const ids = new Set<string>();
    for (const c of components) {
        if (typeof c.id !== "string" || !c.id || typeof c.component !== "string" || !KNOWN.has(c.component)) {
            console.warn("[A2UI] Envelope rejected: unknown or invalid component", c.component ?? c.id ?? c);
            return null;
        }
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

