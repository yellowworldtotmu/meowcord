export declare const AUDIT_LOG_REASON_MAX = 512;
type FieldErrorMap = Record<string, {
    code: string;
    message: string;
}>;
export declare function fieldCaps(): {
    errors: FieldErrorMap;
    fail: (path: string, code: string, message: string) => void;
    text: (path: string, value: unknown, max: number, min?: number) => void;
    list: (path: string, value: unknown, max: number) => unknown[];
    texts: (path: string, value: unknown, maxItems: number, maxLength: number) => void;
    objects: (path: string, value: unknown, max: number) => (readonly [`${string}.${number}`, Record<string, unknown>])[];
    check: () => void;
};
export declare function auditLogReason(header: string | string[] | undefined): string | undefined;
export declare function emojiCaps(caps: ReturnType<typeof fieldCaps>, path: string, emoji: unknown): void;
export declare function onboardingCaps(body: unknown): void;
export declare function onboardingResponsesCaps(body: unknown): void;
export declare function newMemberWelcomeCaps(body: unknown): void;
export declare function discoveryMetadataCaps(body: unknown): void;
export {};
//# sourceMappingURL=fieldCaps.d.ts.map