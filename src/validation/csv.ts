import type {
    ContractRecord,
    CustomerRecord,
    ParsedSourceFile,
    SourceType,
} from "./types";

const SD1_CUSTOMER_FIELDS = [
    "soldToPartyCode",
    "jointCustomer",
    "jointCustomer2Code",
    "jointCustomer3Code",
    "jointCustomer4Code",
    "jointCustomer5Code",
    "jointCustomer6Code",
    "jointCustomer7Code",
    "jointCustomer8Code",
] as const;

const SD1_HEADERS: Record<(typeof SD1_CUSTOMER_FIELDS)[number] | "agreementNumber", string[]> = {
    agreementNumber: ["sales document", "sales document number", "agreement number", "vbeln"],
    soldToPartyCode: ["sold-to party code", "sold to party code", "sold-to party", "sold to party", "kunnr"],
    jointCustomer: ["joint customer", "joint customer 1", "joint customer 1 code"],
    jointCustomer2Code: ["joint customer 2 code", "joint customer 2"],
    jointCustomer3Code: ["joint customer 3 code", "joint customer 3"],
    jointCustomer4Code: ["joint customer 4 code", "joint customer 4"],
    jointCustomer5Code: ["joint customer 5 code", "joint customer 5"],
    jointCustomer6Code: ["joint customer 6 code", "joint customer 6"],
    jointCustomer7Code: ["joint customer 7 code", "joint customer 7"],
    jointCustomer8Code: ["joint customer 8 code", "joint customer 8"],
};

const SDM1_HEADERS = ["kunnr", "customer number", "customer", "customer code"];

export class InputFileError extends Error {
    readonly filename: string;

    constructor(message: string, filename: string) {
        super(`${filename}: ${message}`);
        this.name = "InputFileError";
        this.filename = filename;
    }
}

function identifyFile(name: string): { type: SourceType; date: string } {
    if (!/\.csv$/i.test(name)) {
        throw new InputFileError("file extension must be .csv.", name);
    }
    const typeMatch = name.match(/^(SDM1(?:Customer)?|SD1)(?=[_-])/i);
    if (!typeMatch) {
        throw new InputFileError(
            "filename must begin with SD1 or SDM1Customer/SDM1.",
            name,
        );
    }

    const dateMatches = [...name.matchAll(/(?:^|_)(\d{4})-(\d{2})-(\d{2})(?=_|\.|$)/g)];
    if (dateMatches.length !== 1) {
        throw new InputFileError(
            "expected exactly one filename date in YYYY-MM-DD format.",
            name,
        );
    }

    const [, yearText, monthText, dayText] = dateMatches[0];
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        throw new InputFileError("filename contains an invalid calendar date.", name);
    }

    return {
        type: typeMatch[1].toUpperCase().startsWith("SDM1") ? "SDM1" : "SD1",
        date: `${yearText}-${monthText}-${dayText}`,
    };
}

function decodeCsv(bytes: Uint8Array): string {
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder("utf-16le").decode(bytes.subarray(2));
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        const aligned = bytes.length % 2 === 0 ? bytes.subarray(2) : bytes.subarray(2, bytes.length - 1);
        const swapped = new Uint8Array(aligned.length);
        for (let i = 0; i < aligned.length; i += 2) {
            swapped[i] = aligned[i + 1];
            swapped[i + 1] = aligned[i];
        }
        return new TextDecoder("utf-16le").decode(swapped);
    }
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return new TextDecoder("utf-8").decode(bytes.subarray(3));
    }

    const sampleLength = Math.min(bytes.length, 2048);
    let evenNulls = 0;
    let oddNulls = 0;
    for (let i = 0; i < sampleLength; i += 1) {
        if (bytes[i] === 0) {
            if (i % 2 === 0) evenNulls += 1;
            else oddNulls += 1;
        }
    }
    if (oddNulls > sampleLength / 8) return new TextDecoder("utf-16le").decode(bytes);
    if (evenNulls > sampleLength / 8) {
        const aligned = bytes.length % 2 === 0 ? bytes : bytes.subarray(0, bytes.length - 1);
        const swapped = new Uint8Array(aligned.length);
        for (let i = 0; i < aligned.length; i += 2) {
            swapped[i] = aligned[i + 1];
            swapped[i + 1] = aligned[i];
        }
        return new TextDecoder("utf-16le").decode(swapped);
    }

    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}

function detectDelimiter(text: string): string {
    const firstLine = text.split(/\r\n|\n|\r/, 1)[0] ?? "";
    const counts = new Map<string, number>([[";", 0], [",", 0], ["\t", 0], ["|", 0]]);
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i += 1) {
        const char = firstLine[i];
        if (char === '"') {
            if (inQuotes && firstLine[i + 1] === '"') i += 1;
            else inQuotes = !inQuotes;
        } else if (!inQuotes && counts.has(char)) {
            counts.set(char, (counts.get(char) ?? 0) + 1);
        }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ",";
}

function* parseRows(text: string, delimiter: string, filename: string): Generator<string[]> {
    let row: string[] = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
        const char = text[i];
        if (char === '"') {
            if (inQuotes && text[i + 1] === '"') {
                cell += '"';
                i += 1;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (!inQuotes && char === delimiter) {
            row.push(cell);
            cell = "";
        } else if (!inQuotes && (char === "\n" || char === "\r")) {
            row.push(cell);
            if (row.some((value) => value.trim() !== "")) yield row;
            row = [];
            cell = "";
            if (char === "\r" && text[i + 1] === "\n") i += 1;
        } else {
            cell += char;
        }
    }
    if (inQuotes) {
        throw new InputFileError("CSV has an unclosed quoted field.", filename);
    }
    row.push(cell);
    if (row.some((value) => value.trim() !== "")) yield row;
}

function normalizeHeader(value: string): string {
    return value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function requiredColumnIndexes(
    headers: string[],
    type: SourceType,
    filename: string,
): Map<string, number> {
    const normalized = headers.map(normalizeHeader);
    const fields = type === "SD1"
        ? Object.entries(SD1_HEADERS)
        : [["customerCode", SDM1_HEADERS] as [string, string[]]];
    const indexes = new Map<string, number>();
    const missing: string[] = [];

    for (const [field, aliases] of fields) {
        const aliasSet = new Set(aliases.map(normalizeHeader));
        const matches = normalized.reduce<number[]>((found, header, index) => {
            if (aliasSet.has(header)) found.push(index);
            return found;
        }, []);
        if (matches.length > 1) {
            throw new InputFileError(`ambiguous duplicate column for '${aliases[0]}'.`, filename);
        }
        if (matches.length === 0) missing.push(aliases[0]);
        else indexes.set(field, matches[0]);
    }

    if (missing.length) {
        throw new InputFileError(`missing required column(s): ${missing.join(", ")}.`, filename);
    }
    return indexes;
}

export function parseSourceCsv(name: string, input: ArrayBuffer | Uint8Array): ParsedSourceFile {
    const { type, date } = identifyFile(name);
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (bytes.length === 0) {
        return { name, type, date, state: "empty", records: [], rowIssues: [] };
    }

    const text = decodeCsv(bytes);
    if (!text.replace(/^\uFEFF/, "").trim()) {
        return { name, type, date, state: "empty", records: [], rowIssues: [] };
    }

    const rowIterator = parseRows(text, detectDelimiter(text), name);
    const headerResult = rowIterator.next();
    if (headerResult.done) {
        return { name, type, date, state: "empty", records: [], rowIssues: [] };
    }

    const headers = headerResult.value.map((header) => header.trim());
    if (headers.every((header) => !header)) {
        throw new InputFileError("CSV header row is empty.", name);
    }
    const indexes = requiredColumnIndexes(headers, type, name);
    const rowIssues: string[] = [];
    const records: Array<ContractRecord | CustomerRecord> = [];

    let rowIndex = 1;
    for (const cells of rowIterator) {
        rowIndex += 1;
        if (cells.length !== headers.length) {
            rowIssues.push(
                `Row ${rowIndex + 1} has ${cells.length} cells; expected ${headers.length}.`,
            );
        }
        const cellAt = (field: string) => (cells[indexes.get(field) ?? -1] ?? "").trim();
        if (type === "SDM1") {
            records.push({ customerCode: cellAt("customerCode") } satisfies CustomerRecord);
            continue;
        }

        const agreementNumber = cellAt("agreementNumber");
        if (!agreementNumber) {
            rowIssues.push(`Row ${rowIndex + 1} has no Sales Document/Agreement Number; its customer codes were not validated.`);
        }
        const customerCodes = SD1_CUSTOMER_FIELDS.map(cellAt).filter(Boolean);
        records.push({ agreementNumber, customerCodes } satisfies ContractRecord);
    }

    return {
        name,
        type,
        date,
        state: records.length ? "records" : "empty",
        records,
        rowIssues,
    };
}
