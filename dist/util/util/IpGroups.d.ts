export interface IpGroup {
    key: string;
    family: 4 | 6;
    ip: string;
    pattern: string;
}
export declare const plainIp: (value: unknown) => string | null;
export declare function expandIpv6(value: string): number[] | null;
export declare function ipGroup(value: unknown): IpGroup | null;
export declare const sameIpGroup: (a: unknown, b: unknown) => boolean;
export declare function parseIpRange(entry: string): {
    ip: string;
    family: 4 | 6;
    prefix: number;
} | null;
export declare function ipRangeMatcher(entries: readonly string[]): (value: unknown) => boolean;
//# sourceMappingURL=IpGroups.d.ts.map