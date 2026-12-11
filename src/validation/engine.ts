import type {
    ContractRecord,
    CustomerRecord,
    FileAvailabilityRow,
    MissingCustomerReference,
    ParsedSourceFile,
    ValidationResult,
} from "./types";

function byDate<T extends { date: string }>(a: T, b: T): number {
    return a.date.localeCompare(b.date);
}

function fileAvailability(files: ParsedSourceFile[]): string {
    if (!files.length) return "Not available";
    const emptyCount = files.filter((file) => file.state === "empty").length;
    const recordCount = files.length - emptyCount;
    const detail = `${files.length} file${files.length === 1 ? "" : "s"}`;
    if (recordCount === 0) return `Available - empty (${detail})`;
    if (emptyCount > 0) return `Available - records (${detail}; ${emptyCount} empty)`;
    return `Available - records (${detail})`;
}

function buildInventory(
    sd1Files: ParsedSourceFile[],
    sdm1Files: ParsedSourceFile[],
): FileAvailabilityRow[] {
    const dates = [...new Set([...sd1Files, ...sdm1Files].map((file) => file.date))].sort();
    const datedCustomerFiles = [...sdm1Files].sort(byDate);
    let customerFileIndex = 0;
    let hasCumulativeCustomers = false;
    return dates.map((date) => {
        const sd1 = sd1Files.filter((file) => file.date === date);
        const sdm1 = sdm1Files.filter((file) => file.date === date);
        const contracts = sd1.flatMap((file) => file.records as ContractRecord[]);
        const customers = sdm1.flatMap((file) => file.records as CustomerRecord[]);
        const agreements = new Set(contracts.map((record) => record.agreementNumber).filter(Boolean));
        const kunnrs = new Set(customers.map((record) => record.customerCode).filter(Boolean));
        while (customerFileIndex < datedCustomerFiles.length && datedCustomerFiles[customerFileIndex].date <= date) {
            if ((datedCustomerFiles[customerFileIndex].records as CustomerRecord[])
                .some((record) => Boolean(record.customerCode))) {
                hasCumulativeCustomers = true;
            }
            customerFileIndex += 1;
        }

        let validationStatus: string;
        if (!sd1.length) {
            validationStatus = "No SD1 file to validate";
        } else if (contracts.length === 0) {
            validationStatus = "Incomplete - SD1 file is empty";
        } else if (!hasCumulativeCustomers) {
            validationStatus = "Incomplete - no SDM1 customer records as of this date";
        } else if (sdm1.length && sdm1.every((file) => file.state === "empty")) {
            validationStatus = "Incomplete - SDM1 file(s) are empty";
        } else if (!sdm1.length) {
            validationStatus = "Validated using earlier SDM1 files; no same-date file";
        } else if ([...sd1, ...sdm1].some((file) => file.state === "empty")) {
            validationStatus = "Validated with warning - one or more files are empty";
        } else {
            validationStatus = "Validated";
        }

        const rowIssues = sd1.reduce((count, file) => count + file.rowIssues.length, 0)
            + sdm1.reduce((count, file) => count + file.rowIssues.length, 0);
        if (rowIssues > 0) validationStatus = `Incomplete - ${rowIssues} input row issue(s)`;

        return {
            date,
            sd1FileAvailable: fileAvailability(sd1),
            sd1RecordCount: contracts.length,
            uniqueAgreementCount: agreements.size,
            sdm1FileAvailable: fileAvailability(sdm1),
            sdm1RecordCount: customers.length,
            uniqueKunnrCount: kunnrs.size,
            validationStatus,
        };
    });
}

export function validateSourceFiles(
    sd1Files: ParsedSourceFile[],
    sdm1Files: ParsedSourceFile[],
): ValidationResult {
    if (!sd1Files.some((file) => file.type === "SD1")) {
        throw new Error("Upload at least one valid SD1 Contract Output CSV file.");
    }
    if (!sdm1Files.some((file) => file.type === "SDM1")) {
        throw new Error("Upload at least one valid SDM1 Customer Output CSV file.");
    }

    const contracts = sd1Files
        .filter((file) => file.type === "SD1")
        .sort(byDate);
    const customers = sdm1Files
        .filter((file) => file.type === "SDM1")
        .sort(byDate);
    const customerDates = new Map<string, Set<string>>();

    for (const file of customers) {
        for (const record of file.records as CustomerRecord[]) {
            if (!record.customerCode) continue;
            const dates = customerDates.get(record.customerCode) ?? new Set<string>();
            dates.add(file.date);
            customerDates.set(record.customerCode, dates);
        }
    }

    const laterDateByCustomer = new Map(
        [...customerDates.entries()].map(([code, dates]) => [code, [...dates].sort()] as const),
    );
    const missingByKey = new Map<string, MissingCustomerReference>();
    let customerFileIndex = 0;
    const cumulativeCustomers = new Set<string>();

    for (const file of contracts) {
        while (customerFileIndex < customers.length && customers[customerFileIndex].date <= file.date) {
            const customerFile = customers[customerFileIndex];
            for (const record of customerFile.records as CustomerRecord[]) {
                if (record.customerCode) cumulativeCustomers.add(record.customerCode);
            }
            customerFileIndex += 1;
        }

        for (const record of file.records as ContractRecord[]) {
            if (!record.agreementNumber) continue;
            for (const customerCode of record.customerCodes) {
                if (cumulativeCustomers.has(customerCode)) continue;
                const uniqueKey = `${file.date}\u0000${record.agreementNumber}\u0000${customerCode}`;
                if (missingByKey.has(uniqueKey)) continue;
                const laterDate = laterDateByCustomer.get(customerCode)
                    ?.find((date) => date > file.date) ?? "";
                missingByKey.set(uniqueKey, {
                    agreementNumber: record.agreementNumber,
                    customerCode,
                    sd1FileDate: file.date,
                    foundInLaterFile: laterDate ? "Yes" : "No",
                    laterFileDate: laterDate,
                });
            }
        }
    }

    const missingReferences = [...missingByKey.values()].sort((a, b) =>
        a.sd1FileDate.localeCompare(b.sd1FileDate)
        || a.agreementNumber.localeCompare(b.agreementNumber)
        || a.customerCode.localeCompare(b.customerCode),
    );
    const rowIssues = [...contracts, ...customers].flatMap((file) =>
        file.rowIssues.map((issue) => `${file.name}: ${issue}`),
    );

    return {
        missingReferences,
        inventory: buildInventory(contracts, customers),
        totalSd1Records: contracts.reduce((sum, file) => sum + file.records.length, 0),
        totalSdm1Records: customers.reduce((sum, file) => sum + file.records.length, 0),
        totalUniqueSd1Agreements: new Set(
            contracts.flatMap((file) => (file.records as ContractRecord[])
                .map((record) => record.agreementNumber).filter(Boolean)),
        ).size,
        totalUniqueSdm1Customers: new Set(
            customers.flatMap((file) => (file.records as CustomerRecord[])
                .map((record) => record.customerCode).filter(Boolean)),
        ).size,
        customersFoundLater: new Set(
            missingReferences
                .filter((row) => row.foundInLaterFile === "Yes")
                .map((row) => `${row.sd1FileDate}\u0000${row.customerCode}`),
        ).size,
        rowIssues,
        emptyFiles: [...contracts, ...customers]
            .filter((file) => file.state === "empty")
            .map((file) => file.name),
    };
}
