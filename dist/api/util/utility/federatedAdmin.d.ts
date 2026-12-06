import { HTTPError } from "lambert-server/HTTPError";
export declare const SHADOW_USER_LOCAL_FIELDS: readonly ["disabled", "suspended_until"];
export declare const ACCOUNT_ORIGINS: readonly ["local", "remote", "all"];
export type AccountOrigin = (typeof ACCOUNT_ORIGINS)[number];
export declare const parseOrigin: (value: unknown) => AccountOrigin;
export declare const originClause: (alias: string, origin: AccountOrigin) => string | null;
export declare const shadowUserRefusal: (instance: string, fields: string[]) => HTTPError;
export declare const assertShadowUserEditable: (user: {
    federated_instance?: string | null;
}, fields: string[], allowed?: readonly string[]) => void;
export declare const assertMirrorGuildEditable: (guild: {
    federated_instance?: string | null;
} | null | undefined) => void;
//# sourceMappingURL=federatedAdmin.d.ts.map