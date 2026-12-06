import { KeyObject } from "node:crypto";
export declare const FEDERATION_KEY_FILE = "federation.key";
export declare class FederationKey {
    #private;
    static init(file?: string): void;
    static load(pem: string): void;
    static restore(file?: string): void;
    static get privateKey(): KeyObject;
    static get publicKey(): string;
    static get ready(): boolean;
}
//# sourceMappingURL=FederationKey.d.ts.map