export declare const EmailChange: {
    createCode(user_id: string): string;
    verifyCode(user_id: string, code: string): string | undefined;
    consumeToken(user_id: string, token: string): boolean;
};
//# sourceMappingURL=emailChange.d.ts.map