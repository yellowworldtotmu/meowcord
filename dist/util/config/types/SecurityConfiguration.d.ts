import { CaptchaConfiguration, TwoFactorConfiguration, WebPushConfiguration } from "./subconfigurations";
export declare class SecurityConfiguration {
    captcha: CaptchaConfiguration;
    twoFactor: TwoFactorConfiguration;
    webPush: WebPushConfiguration;
    requestSignature: string;
    jwtSecret: string | null;
    forwardedFor: string | null;
    trustedProxies: string | boolean | null;
    abuseIpDbApiKey: string | null;
    abuseipdbBlacklistRatelimit: number;
    abuseipdbConfidenceScoreTreshold: number;
    ipdataApiKey: string | null;
    mfaBackupCodeCount: number;
    statsWorldReadable: boolean;
    defaultRegistrationTokenExpiration: number;
    cdnSignUrls: boolean;
    cdnSignatureKey: string;
    cdnSignatureDuration: string;
    cdnSignatureIncludeIp: boolean;
    cdnSignatureIncludeUserAgent: boolean;
    allowPrivateNetworkRequests: boolean;
}
//# sourceMappingURL=SecurityConfiguration.d.ts.map