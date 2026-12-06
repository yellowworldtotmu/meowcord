export interface RestrictionBody {
    code: number;
    message: string;
    restriction: string;
    reason?: string;
    ends_at?: string;
}
export declare const restrictionError: (status: number, body: RestrictionBody) => Error & {
    name: string;
    status: number;
    body: RestrictionBody;
};
//# sourceMappingURL=RestrictionError.d.ts.map