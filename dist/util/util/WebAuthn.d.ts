import { Fido2Lib } from "fido2-lib";
export declare const WebAuthn: {
    fido2: Fido2Lib | null;
    init: () => void;
};
export declare function generateWebAuthnTicket(challenge: string): Promise<string>;
export declare function verifyWebAuthnToken(token: string): Promise<unknown>;
//# sourceMappingURL=WebAuthn.d.ts.map