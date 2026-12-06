export declare const PhoneVerification: {
    normalize(phone: unknown): string;
    send(phone: string, user_id?: string): void;
    verify(phone: string, code: unknown, user_id?: string): string | undefined;
    readToken(token: unknown, user_id: string): string | undefined;
};
//# sourceMappingURL=phoneVerification.d.ts.map