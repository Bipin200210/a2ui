import { strToU8, zipSync } from "fflate";
import type { FileAvailabilityRow, MissingCustomerReference } from "./types";

const MISSING_HEADERS = [
    "Agreement Number",
    "Missing Customer Code",
    "SD1 File Date",
    "Found in Later SDM1 File",
    "Later SDM1 File Date",
];

const COLUMN_WIDTHS = [24, 26, 18, 26, 22];

function xmlEscape(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function columnName(index: number): string {
    let value = index + 1;
    let name = "";
    while (value > 0) {
        const remainder = (value - 1) % 26;
        name = String.fromCharCode(65 + remainder) + name;
        value = Math.floor((value - 1) / 26);
    }
    return name;
}

function textCell(reference: string, value: string, style?: number): string {
    const styleAttribute = style === undefined ? "" : ` s="${style}"`;
    return `<c r="${reference}"${styleAttribute} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
}

function missingCustomersSheet(references: MissingCustomerReference[]): string {
    const lastRow = references.length + 1;
    const headerCells = MISSING_HEADERS
        .map((header, index) => textCell(`${columnName(index)}1`, header, 1))
        .join("");
    const dataRows = references.map((reference, rowIndex) => {
        const rowNumber = rowIndex + 2;
        const values = [
            reference.agreementNumber,
            reference.customerCode,
            reference.sd1FileDate,
            reference.foundInLaterFile,
            reference.laterFileDate,
        ];
        return `<row r="${rowNumber}">${values
            .map((value, index) => textCell(`${columnName(index)}${rowNumber}`, value))
            .join("")}</row>`;
    }).join("");
    const columns = COLUMN_WIDTHS.map((width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
    ).join("");

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${columns}</cols>
<sheetData><row r="1">${headerCells}</row>${dataRows}</sheetData>
<autoFilter ref="A1:E${lastRow}"/>
</worksheet>`;
}

export async function createMissingCustomerWorkbook(
    references: MissingCustomerReference[],
): Promise<ArrayBuffer> {
    const workbookFiles = {
        "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`),
        "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
        "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<bookViews><workbookView/></bookViews>
<sheets><sheet name="Missing Customers" sheetId="1" r:id="rId1"/></sheets>
</workbook>`),
        "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`),
        "xl/styles.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`),
        "xl/worksheets/sheet1.xml": strToU8(missingCustomersSheet(references)),
    };
    const bytes = zipSync(workbookFiles, { level: 6 });
    const result = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(result).set(bytes);
    return result;
}

export function createInventoryCsv(rows: FileAvailabilityRow[]): string {
    const headers = [
        "Date",
        "SD1 File Available",
        "SD1 Record Count",
        "Unique Agreement Count",
        "SDM1 File Available",
        "SDM1 Record Count",
        "Unique KUNNR Count",
        "Validation Status",
    ];
    const escape = (value: string | number) => {
        const text = String(value);
        return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    return [
        headers.map(escape).join(","),
        ...rows.map((row) => [
            row.date,
            row.sd1FileAvailable,
            row.sd1RecordCount,
            row.uniqueAgreementCount,
            row.sdm1FileAvailable,
            row.sdm1RecordCount,
            row.uniqueKunnrCount,
            row.validationStatus,
        ].map(escape).join(",")),
    ].join("\r\n");
}
