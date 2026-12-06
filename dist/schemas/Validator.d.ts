import Ajv from "ajv";
import type { AnyValidateFunction } from "ajv/dist/core";
export declare function getAjv(): Ajv;
export declare function usePrecompiledSchemas(validators: Record<string, AnyValidateFunction>): void;
export declare function validateSchema<G extends object>(schema: string, data: G): G;
//# sourceMappingURL=Validator.d.ts.map