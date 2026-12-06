export declare const STAFF_DISABLED_FLAG: bigint;
export declare const isStaffDisabled: (flags: number | string | bigint | null | undefined) => boolean;
export declare const withStaffDisabled: (flags: number | string | bigint | null | undefined, disabled: boolean) => number;
export declare const staffDisableColumns: () => {
    disabled: boolean;
    flags: () => string;
};
//# sourceMappingURL=staffDisable.d.ts.map