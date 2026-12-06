import { ErrorObject } from "ajv";
export interface FieldErrorResponse {
    code: number;
    message: string;
    errors: ErrorList;
}
export type ErrorList = Record<string, ObjectErrorContent>;
export type ErrorContent = {
    code: string;
    message: string;
};
export type ObjectErrorContent = {
    _errors: ErrorContent[];
};
export declare function makeObjectErrorContent(code: string, message: string): ObjectErrorContent;
export declare function FieldErrors(fields: Record<string, {
    code?: string;
    message: string;
}>, errors?: ErrorObject[]): FieldError;
export declare class FieldError extends Error {
    code: string | number;
    message: string;
    errors?: ErrorList | undefined;
    _ajvErrors?: ErrorObject[] | undefined;
    constructor(code: string | number, message: string, errors?: ErrorList | undefined, _ajvErrors?: ErrorObject[] | undefined);
}
//# sourceMappingURL=FieldError.d.ts.map