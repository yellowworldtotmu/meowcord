import { E2eeUserKeysResponse } from "@spacebar/schemas";
export declare function cleanRemoteKeys(raw: unknown, homeUserId: string): E2eeUserKeysResponse | null;
export declare function remoteE2eeKeys(ids: string[], options?: {
    force?: boolean;
    channel_id?: string;
}): Promise<Map<string, E2eeUserKeysResponse>>;
export declare const invalidateRemoteE2eeKeys: (user_id: string) => Promise<void>;
export declare function formerMemberWith(user_id: string, instance: string): Promise<boolean>;
export declare function friendInHostChannel(user_id: string, instance: string, channel: string | undefined): Promise<boolean>;
export declare function sharesWithInstance(user_id: string, instance: string, channel?: string): Promise<boolean>;
//# sourceMappingURL=federationE2ee.d.ts.map