import test from "node:test";
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";

import { parseSourceCsv } from "../src/validation/csv.ts";
import { validateSourceFiles } from "../src/validation/engine.ts";
import {
    createInventoryCsv,
    createMissingCustomerWorkbook,
} from "../src/validation/report.ts";

const sd1Headers = [
    "Sales Document",
    "Sold-to Party Code",
    "Joint Customer",
    "Joint Customer 2 Code",
    "Joint Customer 3 Code",
    "Joint Customer 4 Code",
    "Joint Customer 5 Code",
    "Joint Customer 6 Code",
    "Joint Customer 7 Code",
    "Joint Customer 8 Code",
];
const sdm1Headers = ["KUNNR"];

function csvCell(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function makeSd1(date, rows, suffix = "021518") {
    const content = [
        sd1Headers.map(csvCell).join(","),
        ...rows.map((row) => [
            row.agreement,
            ...Array.from({ length: 9 }, (_, index) => row.codes?.[index] ?? ""),
        ].map(csvCell).join(",")),
    ].join("\r\n");
    const name = `SD1_Output_ZSDREP183_20261113021518_${date}_${suffix}.csv`;
    return parseSourceCsv(name, new TextEncoder().encode(content));
}

function makeSdm1(date, codes, suffix = "023018") {
    const content = [
        sdm1Headers.map(csvCell).join(","),
        ...codes.map(csvCell),
    ].join("\r\n");
    const name = `SDM1Customer_Output_20261113023018_${date}_${suffix}.csv`;
    return parseSourceCsv(name, new TextEncoder().encode(content));
}

function emptyFile(type, date) {
    const prefix = type === "SD1" ? "SD1_Output" : "SDM1Customer_Output";
    return parseSourceCsv(`${prefix}_20261113023018_${date}_023018.csv`, new Uint8Array());
}

function validate(sd1, sdm1) {
    return validateSourceFiles(sd1, sdm1);
}

test("validates Sold-to code and Joint Customer when both exist", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "0000123", codes: ["000100", "000200"] }])],
        [makeSdm1("2026-11-13", ["000100", "000200"])],
    );
    assert.equal(result.missingReferences.length, 0);
    assert.equal(result.totalUniqueSdm1Customers, 2);
});

test("reports missing Sold-to and Joint Customer codes, including all nine fields", () => {
    const result = validate(
        [makeSd1("2026-11-13", [
            { agreement: "A1", codes: ["SOLD", "JOINT"] },
            { agreement: "A2", codes: ["1", "2", "3", "4", "5", "6", "7", "8", "9"] },
        ])],
        [makeSdm1("2026-11-13", [])],
    );
    assert.equal(result.missingReferences.length, 11);
    assert.deepEqual(
        result.missingReferences.filter((row) => row.agreementNumber === "A2").map((row) => row.customerCode),
        ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
    );
});

test("applies cumulative historical snapshots and isolates later SDM1 records", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "C1", codes: ["OLD", "NEXT"] }])],
        [
            makeSdm1("2026-11-05", ["OLD"]),
            makeSdm1("2026-11-07", ["OLD"]),
            makeSdm1("2026-11-12", ["OLD"]),
            makeSdm1("2026-11-13", ["OLD"]),
            makeSdm1("2026-11-14", ["NEXT"]),
            makeSdm1("2026-11-18", ["NEXT"]),
        ],
    );
    assert.deepEqual(result.missingReferences, [{
        agreementNumber: "C1",
        customerCode: "NEXT",
        sd1FileDate: "2026-11-13",
        foundInLaterFile: "Yes",
        laterFileDate: "2026-11-14",
    }]);
});

test("marks a customer never found in later files as No and leaves the date blank", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "C1", codes: ["NEVER"] }])],
        [makeSdm1("2026-11-13", ["OTHER"])],
    );
    assert.equal(result.missingReferences[0].foundInLaterFile, "No");
    assert.equal(result.missingReferences[0].laterFileDate, "");
});

test("preserves leading zeros in agreement and customer codes", () => {
    const source = makeSd1("2026-11-13", [{ agreement: "0000042", codes: ["00000123"] }]);
    const result = validate([source], [makeSdm1("2026-11-13", [])]);
    assert.equal(source.records[0].agreementNumber, "0000042");
    assert.equal(result.missingReferences[0].customerCode, "00000123");
});

test("validates multiple SD1 dates against independent snapshots", () => {
    const result = validate(
        [
            makeSd1("2026-11-13", [{ agreement: "A", codes: ["LATER"] }]),
            makeSd1("2026-11-18", [{ agreement: "B", codes: ["LATER"] }]),
        ],
        [
            makeSdm1("2026-11-12", ["BASE"]),
            makeSdm1("2026-11-18", ["LATER"]),
        ],
    );
    assert.deepEqual(result.missingReferences.map((row) => [row.sd1FileDate, row.customerCode]), [
        ["2026-11-13", "LATER"],
    ]);
    assert.equal(result.inventory.find((row) => row.date === "2026-11-13").validationStatus,
        "Validated using earlier SDM1 files; no same-date file");
});

test("combines multiple SDM1 files on the same date", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "A", codes: ["X", "Y"] }])],
        [makeSdm1("2026-11-13", ["X"]), makeSdm1("2026-11-13", ["Y"], "024000")],
    );
    assert.equal(result.missingReferences.length, 0);
    assert.equal(result.inventory.find((row) => row.date === "2026-11-13").uniqueKunnrCount, 2);
});

test("deduplicates repeated item references without merging agreements", () => {
    const result = validate(
        [makeSd1("2026-11-13", [
            { agreement: "A1", codes: ["MISS", "KNOWN"] },
            { agreement: "A1", codes: ["MISS", "KNOWN"] },
            { agreement: "A2", codes: ["MISS"] },
        ])],
        [makeSdm1("2026-11-13", ["KNOWN"])],
    );
    assert.deepEqual(result.missingReferences.map((row) => row.agreementNumber), ["A1", "A2"]);
    assert.equal(result.totalSd1Records, 3);
});

test("handles empty SD1 and SDM1 files as incomplete, not successful zero-result validation", () => {
    const emptySd1 = emptyFile("SD1", "2026-11-13");
    const emptySdm1 = emptyFile("SDM1", "2026-11-13");
    const sd1Result = validate([emptySd1], [makeSdm1("2026-11-13", ["C"])]);
    const sdm1Result = validate(
        [makeSd1("2026-11-13", [{ agreement: "A", codes: ["C"] }])],
        [emptySdm1],
    );
    assert.match(sd1Result.inventory[0].validationStatus, /Incomplete - SD1 file is empty/);
    assert.match(sdm1Result.inventory[0].validationStatus, /Incomplete - no SDM1 customer records/);
    assert.deepEqual(sd1Result.emptyFiles, [emptySd1.name]);
    assert.deepEqual(sdm1Result.emptyFiles, [emptySdm1.name]);
});

test("records a missing SDM1 snapshot date in the date-wise inventory", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "A", codes: ["X"] }])],
        [makeSdm1("2026-11-05", ["X"])],
    );
    const row = result.inventory.find((item) => item.date === "2026-11-13");
    assert.equal(row.sdm1FileAvailable, "Not available");
    assert.equal(row.validationStatus, "Validated using earlier SDM1 files; no same-date file");
});

test("keeps the same customer in distinct agreements as separate references", () => {
    const result = validate(
        [makeSd1("2026-11-13", [
            { agreement: "0001", codes: ["0009"] },
            { agreement: "0002", codes: ["0009"] },
        ])],
        [makeSdm1("2026-11-12", [])],
    );
    assert.equal(result.missingReferences.length, 2);
    assert.deepEqual(result.missingReferences.map((row) => row.agreementNumber), ["0001", "0002"]);
});

test("counts a later-found customer once per snapshot even when referenced by multiple agreements", () => {
    const result = validate(
        [makeSd1("2026-11-13", [
            { agreement: "A1", codes: ["LATER"] },
            { agreement: "A2", codes: ["LATER"] },
        ])],
        [makeSdm1("2026-11-18", ["LATER"])],
    );
    assert.equal(result.missingReferences.length, 2);
    assert.equal(result.customersFoundLater, 1);
});

test("handles quoted CSV values, semicolon delimiters and Windows-1252 encoding", () => {
    const header = `${sdm1Headers.join(";")};Description\r\n`;
    const encodedHeader = new TextEncoder().encode(header);
    const windows1252 = new Uint8Array([...encodedHeader, 34, 48, 48, 48, 55, 34, 59, 99, 97, 102, 233, 13, 10]);
    const semicolonFile = parseSourceCsv(
        "SDM1Customer_Output_20261113023018_2026-11-13_024505.csv",
        windows1252,
    );
    assert.equal(semicolonFile.records[0].customerCode, "0007");
});

test("rejects malformed or date-ambiguous filenames and missing required headers", () => {
    assert.throws(
        () => parseSourceCsv("SD1_Output_2026-02-30.csv", new Uint8Array()),
        /invalid calendar date/,
    );
    assert.throws(
        () => parseSourceCsv("SD1_Output_2026-11-13_2026-11-14.csv", new Uint8Array()),
        /exactly one filename date/,
    );
    assert.throws(
        () => parseSourceCsv(
            "SDM1Customer_Output_2026-11-13.csv",
            new TextEncoder().encode("Name\r\n1"),
        ),
        /missing required column/,
    );
    assert.throws(
        () => parseSourceCsv(
            "SDM1Customer_Output_2026-11-13.csv",
            new TextEncoder().encode("KUNNR,Customer Code\r\n1,1"),
        ),
        /ambiguous duplicate column/,
    );
});

test("Excel report has one required worksheet, filters, frozen header, widths, and string values", async () => {
    const workbookBytes = await createMissingCustomerWorkbook([{
        agreementNumber: "0000042",
        customerCode: "00000123",
        sd1FileDate: "2026-11-13",
        foundInLaterFile: "Yes",
        laterFileDate: "2026-11-14",
    }]);
    const files = unzipSync(new Uint8Array(workbookBytes));
    assert.deepEqual(Object.keys(files).sort(), [
        "[Content_Types].xml",
        "_rels/.rels",
        "xl/_rels/workbook.xml.rels",
        "xl/styles.xml",
        "xl/workbook.xml",
        "xl/worksheets/sheet1.xml",
    ].sort());
    const workbookXml = strFromU8(files["xl/workbook.xml"]);
    assert.equal((workbookXml.match(/<sheet /g) ?? []).length, 1);
    assert.match(workbookXml, /name="Missing Customers"/);
    const worksheetXml = strFromU8(files["xl/worksheets/sheet1.xml"]);
    assert.deepEqual(
        [...worksheetXml.matchAll(/<t xml:space="preserve">([^<]*)<\/t>/g)].slice(0, 5).map((match) => match[1]),
        [
            "Agreement Number",
            "Missing Customer Code",
            "SD1 File Date",
            "Found in Later SDM1 File",
            "Later SDM1 File Date",
        ],
    );
    assert.match(worksheetXml, /<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"\/>/);
    assert.match(worksheetXml, /<autoFilter ref="A1:E2"\/>/);
    assert.match(worksheetXml, /<col min="1" max="1" width="24" customWidth="1"\/>/);
    assert.match(worksheetXml, /<c r="A2" t="inlineStr"><is><t xml:space="preserve">0000042<\/t><\/is><\/c>/);
    assert.match(worksheetXml, /<c r="B2" t="inlineStr"><is><t xml:space="preserve">00000123<\/t><\/is><\/c>/);
});

test("exports an independent date-wise inventory", () => {
    const result = validate(
        [makeSd1("2026-11-13", [{ agreement: "A", codes: ["X"] }])],
        [makeSdm1("2026-11-12", ["X"])],
    );
    const inventoryCsv = createInventoryCsv(result.inventory);
    assert.match(inventoryCsv, /Date,SD1 File Available,SD1 Record Count/);
    assert.match(inventoryCsv, /2026-11-13/);
    assert.match(inventoryCsv, /Not available/);
});

