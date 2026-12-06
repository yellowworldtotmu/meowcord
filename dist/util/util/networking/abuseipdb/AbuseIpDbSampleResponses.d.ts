export type AbuseIpDbCheckResponse = typeof abuseIpDbCheckResponseSample;
export type AbuseIpDbBlacklistResponse = typeof abuseIpDbBlacklistResponseSample;
declare const abuseIpDbCheckResponseSample: {
    data: {
        ipAddress: string;
        isPublic: boolean;
        ipVersion: number;
        isWhitelisted: boolean;
        abuseConfidenceScore: number;
        countryCode: string;
        countryName: string;
        usageType: string;
        isp: string;
        domain: string;
        hostnames: never[];
        isTor: boolean;
        totalReports: number;
        numDistinctUsers: number;
        lastReportedAt: string;
        reports: {
            reportedAt: string;
            comment: string;
            categories: number[];
            reporterId: number;
            reporterCountryCode: string;
            reporterCountryName: string;
        }[];
    };
};
declare const abuseIpDbBlacklistResponseSample: {
    meta: {
        generatedAt: string;
    };
    data: {
        ipAddress: string;
        abuseConfidenceScore: number;
        lastReportedAt: string;
    }[];
};
export {};
//# sourceMappingURL=AbuseIpDbSampleResponses.d.ts.map