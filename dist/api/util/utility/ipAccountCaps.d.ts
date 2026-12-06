import { IpGroup } from "@spacebar/util/util/IpGroups";
export declare function isIpCapExempt(ip: unknown): boolean;
export declare function accountsRegisteredFrom(group: IpGroup): Promise<string[]>;
export declare function accountsSignedInFrom(group: IpGroup, activeDays: number): Promise<string[]>;
export declare function assertRegistrationIpCap(ip: string | undefined, username?: string): Promise<void>;
export declare function assertLoginIpCap(ip: string | undefined, user: {
    id: string;
    rights?: string | null;
    username?: string | null;
}): Promise<void>;
//# sourceMappingURL=ipAccountCaps.d.ts.map