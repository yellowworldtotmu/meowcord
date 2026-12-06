import type { Request } from "express";
import { CaptchaRequiredResponse } from "@spacebar/schemas";
import type { CapContext } from "./localCap";
export interface CaptchaVerifyResult {
    success: boolean;
    "error-codes"?: string[];
}
export declare function captchaKeyFrom(req: Request): string | null | undefined;
export declare function capEndpoint(): string | null;
export declare function capContextEndpoint(context: CapContext): string | null;
export declare function captchaEnabled(): boolean;
export declare function capSitekey(): string;
export declare function verifyCaptcha(response: string, consume?: boolean, context?: CapContext): Promise<CaptchaVerifyResult>;
export declare function checkCaptcha(required: boolean, response: string | null | undefined, context?: CapContext): Promise<CaptchaRequiredResponse | null>;
export declare function registrationCapEndpoint(): string;
export declare function checkRegistrationCaptcha(response: string | null | undefined, consume?: boolean): Promise<CaptchaRequiredResponse | null>;
//# sourceMappingURL=captcha.d.ts.map