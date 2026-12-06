import { IpDataIpLookupResponse } from "./IpDataSampleResponses";
export declare class IpDataClient {
    private static ipInfoCache;
    static getIpInfo(ip: string): Promise<IpDataIpLookupResponse | null>;
}
//# sourceMappingURL=IpDataClient.d.ts.map