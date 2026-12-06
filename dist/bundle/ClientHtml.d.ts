export declare const GLOBAL_ENV_SCRIPT: RegExp;
export declare const CLIENT_INJECT_MARKER = "<!-- meowcord:client-inject -->";
export declare const ENDPOINT_KEYS: string[];
export declare const EXTRA_CLIENT_ROOTS: string[];
export interface ClientJoinReason {
    required: boolean;
    minLength: number;
    maxLength: number;
    approval: boolean;
}
export interface ClientEnvSettings {
    instanceName: string;
    instanceId: string | null;
    activityApplicationHost: string | null;
    loadingTips: string[] | null;
    loadingSvg: string | null;
    icon: string | null;
    logo: string | null;
    helpUrl: string | null;
    allowSlowmodeBypass: boolean;
    e2eeTrustServer: boolean;
    maxGroupDmRecipients: number;
    emailRequired: boolean;
    joinReason: ClientJoinReason | null;
}
export declare const baseGlobalEnv: (parsed: Record<string, unknown>) => {
    [k: string]: unknown;
};
export declare const clientEnvScript: (base: Record<string, unknown>, settings: ClientEnvSettings) => string;
export declare const prepareClientHtml: (source: string) => string;
export declare const escapeTitle: (name: string) => string;
export declare const appMetaTags: (title: string, appleTouchIcon: string) => string;
export declare const finishClientHtml: (prepared: string, inject: string, title: string, appMeta: string) => string;
export declare const vencordScriptTag: (hash: string | null) => string;
export declare const clientRootsFromEntry: (source: string) => Set<string> | null;
//# sourceMappingURL=ClientHtml.d.ts.map