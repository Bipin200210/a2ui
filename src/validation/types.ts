export type SourceType = "SD1" | "SDM1";
export type FileState = "empty" | "records";

export interface ContractRecord {
    agreementNumber: string;
    customerCodes: string[];
}

export interface CustomerRecord {
    customerCode: string;
}

export interface ParsedSourceFile {
    name: string;
    type: SourceType;
    date: string;
    state: FileState;
    records: Array<ContractRecord | CustomerRecord>;
    rowIssues: string[];
}

export interface MissingCustomerReference {
    agreementNumber: string;
    customerCode: string;
    sd1FileDate: string;
    foundInLaterFile: "Yes" | "No";
    laterFileDate: string;
}

export interface FileAvailabilityRow {
    date: string;
    sd1FileAvailable: string;
    sd1RecordCount: number;
    uniqueAgreementCount: number;
    sdm1FileAvailable: string;
    sdm1RecordCount: number;
    uniqueKunnrCount: number;
    validationStatus: string;
}

export interface ValidationResult {
    missingReferences: MissingCustomerReference[];
    inventory: FileAvailabilityRow[];
    totalSd1Records: number;
    totalSdm1Records: number;
    totalUniqueSd1Agreements: number;
    totalUniqueSdm1Customers: number;
    customersFoundLater: number;
    rowIssues: string[];
    emptyFiles: string[];
}
