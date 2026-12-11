import { useMemo, useState, type ChangeEvent } from "react";
import { parseSourceCsv, InputFileError } from "../validation/csv";
import { validateSourceFiles } from "../validation/engine";
import { createInventoryCsv, createMissingCustomerWorkbook } from "../validation/report";
import type { ParsedSourceFile, SourceType, ValidationResult } from "../validation/types";
import "./ContractValidation.css";

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_UPLOAD_SIZE_BYTES = 250 * 1024 * 1024;

interface FileInputState {
    files: File[];
    error: string;
}

function saveDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function FilePicker({
    label,
    description,
    inputId,
    value,
    disabled,
    onChange,
}: {
    label: string;
    description: string;
    inputId: string;
    value: FileInputState;
    disabled: boolean;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
    return (
        <div className="validation-file-picker">
            <label htmlFor={inputId}>{label}</label>
            <p>{description}</p>
            <input id={inputId} type="file" accept=".csv,text/csv" multiple disabled={disabled} onChange={onChange} />
            {value.files.length > 0 && (
                <ul className="validation-file-list" aria-label={`${label} selected files`}>
                    {value.files.map((file, index) => (
                        <li key={`${file.name}:${file.lastModified}:${file.size}:${index}`}>
                            <span>{file.name}</span>
                            <small>{(file.size / (1024 * 1024)).toFixed(2)} MiB</small>
                        </li>
                    ))}
                </ul>
            )}
            {value.error && <p className="validation-error" role="alert">{value.error}</p>}
        </div>
    );
}

async function parseSelectedFiles(files: File[], expectedType: SourceType): Promise<ParsedSourceFile[]> {
    const parsed: ParsedSourceFile[] = [];
    for (const file of files) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
            throw new InputFileError(
                `file exceeds the browser upload limit of ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MiB.`,
                file.name,
            );
        }
        const source = parseSourceCsv(file.name, await file.arrayBuffer());
        if (source.type !== expectedType) {
            throw new InputFileError(`file was selected as ${expectedType} but its name identifies it as ${source.type}.`, file.name);
        }
        parsed.push(source);
    }
    return parsed;
}

function Stat({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="validation-stat">
            <span>{label}</span>
            <strong>{value}</strong>
        </div>
    );
}

export default function ContractValidation() {
    const [sd1, setSd1] = useState<FileInputState>({ files: [], error: "" });
    const [sdm1, setSdm1] = useState<FileInputState>({ files: [], error: "" });
    const [result, setResult] = useState<ValidationResult | null>(null);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");
    const [reportError, setReportError] = useState("");
    const [reportBusy, setReportBusy] = useState(false);

    const hasFiles = sd1.files.length > 0 && sdm1.files.length > 0;
    const incompleteDates = useMemo(
        () => result?.inventory.filter((row) => row.validationStatus.startsWith("Incomplete")) ?? [],
        [result],
    );

    const updateSelection = (
        event: ChangeEvent<HTMLInputElement>,
        setter: typeof setSd1,
        expectedType: SourceType,
    ) => {
        const files = Array.from(event.currentTarget.files ?? []);
        const validName = expectedType === "SD1"
            ? /^SD1[_-]/i
            : /^SDM1(?:Customer)?[_-]/i;
        const invalid = files.find((file) => !validName.test(file.name) || !/\.csv$/i.test(file.name));
        setter({
            files,
            error: invalid
                ? `Filename "${invalid.name}" does not match the ${expectedType} naming convention.`
                : "",
        });
        setResult(null);
        setError("");
        setReportError("");
    };

    const runValidation = async () => {
        setProcessing(true);
        setResult(null);
        setError("");
        setReportError("");
        try {
            if (!sd1.files.length || !sdm1.files.length) {
                throw new Error("Select at least one SD1 file and one SDM1 file before validating.");
            }
            const totalBytes = [...sd1.files, ...sdm1.files]
                .reduce((total, file) => total + file.size, 0);
            if (totalBytes > MAX_UPLOAD_SIZE_BYTES) {
                throw new Error(`Combined CSV uploads exceed the ${MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)} MiB browser limit.`);
            }
            const [sd1Files, sdm1Files] = await Promise.all([
                parseSelectedFiles(sd1.files, "SD1"),
                parseSelectedFiles(sdm1.files, "SDM1"),
            ]);
            const validated = validateSourceFiles(sd1Files, sdm1Files);
            setResult(validated);
            if (validated.rowIssues.length > 0) {
                setError(`${validated.rowIssues.length} input row issue(s) were found. Review the date-wise inventory; affected rows may not have been validated.`);
            }
            console.info("[SD1-SDM1 validation] completed", {
                sd1Records: validated.totalSd1Records,
                sdm1Records: validated.totalSdm1Records,
                missingReferences: validated.missingReferences.length,
                rowIssues: validated.rowIssues.length,
            });
        } catch (caught) {
            const message = caught instanceof Error ? caught.message : "Unexpected validation error.";
            setError(message);
            console.error("[SD1-SDM1 validation] failed", caught);
        } finally {
            setProcessing(false);
        }
    };

    const downloadMissingReport = async () => {
        if (!result) return;
        setReportBusy(true);
        setReportError("");
        try {
            const workbook = await createMissingCustomerWorkbook(result.missingReferences);
            saveDownload(
                new Blob([workbook], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
                "SD1-SDM1-Missing-Customers.xlsx",
            );
        } catch (caught) {
            const message = caught instanceof Error ? caught.message : "Excel report could not be generated.";
            setReportError(message);
            console.error("[SD1-SDM1 validation] Excel generation failed", caught);
        } finally {
            setReportBusy(false);
        }
    };

    const downloadInventory = () => {
        if (!result) return;
        const csv = createInventoryCsv(result.inventory);
        saveDownload(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), "SD1-SDM1-File-Inventory.csv");
    };

    return (
        <main className="contract-validation">
            <header className="validation-heading">
                <div>
                    <p className="validation-eyebrow">Data quality workspace</p>
                    <h1>SD1–SDM1 Customer Validation</h1>
                    <p>Compare contract customer codes against date-aware SDM1 customer snapshots.</p>
                </div>
            </header>

            <section className="validation-upload-card" aria-labelledby="validation-upload-title">
                <div className="validation-card-title">
                    <div>
                        <h2 id="validation-upload-title">Input files</h2>
                        <p>Select all relevant CSV files. Filename dates determine the validation snapshots.</p>
                    </div>
                    <button type="button" className="validation-primary-button" disabled={!hasFiles || processing || Boolean(sd1.error) || Boolean(sdm1.error)} onClick={() => void runValidation()}>
                        {processing ? "Validating files…" : "Validate"}
                    </button>
                </div>
                <div className="validation-upload-grid">
                    <FilePicker
                        inputId="sd1-files"
                        label="SD1 Contract Output"
                        description="Choose one or more files named SD1_…_YYYY-MM-DD_….csv"
                        value={sd1}
                        disabled={processing}
                        onChange={(event) => updateSelection(event, setSd1, "SD1")}
                    />
                    <FilePicker
                        inputId="sdm1-files"
                        label="SDM1 Customer Output"
                        description="Choose one or more files named SDM1Customer_…_YYYY-MM-DD_….csv"
                        value={sdm1}
                        disabled={processing}
                        onChange={(event) => updateSelection(event, setSdm1, "SDM1")}
                    />
                </div>
                <p className="validation-security-note">Files are processed in this browser and are not uploaded to a server. Limits: 100 MiB per file and 250 MiB combined, to protect browser memory.</p>
                {error && <div className="validation-error validation-banner" role="alert">{error}</div>}
            </section>

            {processing && (
                <p className="validation-processing" role="status" aria-live="polite">
                    Reading CSV files and building cumulative customer snapshots…
                </p>
            )}

            {result && (
                <>
                    <section className="validation-results" aria-labelledby="validation-summary-title" aria-live="polite">
                        <div className="validation-card-title">
                            <div>
                                <h2 id="validation-summary-title">Validation summary</h2>
                                <p>Missing status is based on the SD1 filename date; later availability is reported separately.</p>
                            </div>
                            <div className="validation-download-actions">
                                <button type="button" onClick={() => void downloadMissingReport()} disabled={reportBusy}>
                                    {reportBusy ? "Creating Excel…" : "Download missing-customer Excel"}
                                </button>
                                <button type="button" className="validation-secondary-button" onClick={downloadInventory}>
                                    Download file inventory CSV
                                </button>
                            </div>
                        </div>
                        <div className="validation-stats">
                            <Stat label="SD1 records" value={result.totalSd1Records} />
                            <Stat label="Unique agreements" value={result.totalUniqueSd1Agreements} />
                            <Stat label="SDM1 records" value={result.totalSdm1Records} />
                            <Stat label="Unique KUNNR codes" value={result.totalUniqueSdm1Customers} />
                            <Stat label="Missing customer references" value={result.missingReferences.length} />
                            <Stat label="Found in later files" value={result.customersFoundLater} />
                        </div>
                        {reportError && <p className="validation-error" role="alert">{reportError}</p>}
                        {result.emptyFiles.length > 0 && (
                            <div className="validation-warning" role="status">
                                Empty file(s) were supplied and are not treated as successful zero-record validation: {result.emptyFiles.join(", ")}
                            </div>
                        )}
                        {incompleteDates.length > 0 && (
                            <div className="validation-warning" role="status">
                                {incompleteDates.length} date(s) have incomplete validation. Check their status in the inventory.
                            </div>
                        )}
                    </section>

                    <section className="validation-inventory" aria-labelledby="validation-inventory-title">
                        <h2 id="validation-inventory-title">Date-wise file availability</h2>
                        <div className="validation-table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>SD1 file availability</th>
                                        <th>SD1 records</th>
                                        <th>Unique agreements</th>
                                        <th>SDM1 file availability</th>
                                        <th>SDM1 records</th>
                                        <th>Unique KUNNR</th>
                                        <th>Validation status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {result.inventory.map((row) => (
                                        <tr key={row.date}>
                                            <td>{row.date}</td>
                                            <td>{row.sd1FileAvailable}</td>
                                            <td>{row.sd1RecordCount}</td>
                                            <td>{row.uniqueAgreementCount}</td>
                                            <td>{row.sdm1FileAvailable}</td>
                                            <td>{row.sdm1RecordCount}</td>
                                            <td>{row.uniqueKunnrCount}</td>
                                            <td>{row.validationStatus}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}
