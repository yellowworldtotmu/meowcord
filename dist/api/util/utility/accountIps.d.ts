export declare const normalizeIp: (value: string | undefined | null) => string | null;
export declare const parseIp: (value: unknown) => string | null;
export declare const ipVariants: (value: string) => string[];
export declare const sqlNormalizedIp: (column: string) => string;
export declare const isIpBanned: (value: string | undefined | null) => Promise<boolean>;
export declare const assertIpNotBanned: (value: string | undefined | null, message: string) => Promise<void>;
export declare function ipBansFor(ips: string[]): Promise<Map<string, string>>;
export declare function listIps(opts: {
    prefix?: string;
    ips?: string[];
    limit: number;
    offset: number;
}): Promise<{
    total: number;
    ips: {
        ip: string;
        accounts: number;
        registrations: number;
        last_seen: string | null;
        ban_id: string | null;
    }[];
}>;
//# sourceMappingURL=accountIps.d.ts.map