"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityConfiguration = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const subconfigurations_1 = require("./subconfigurations");
class SecurityConfiguration {
    captcha = new subconfigurations_1.CaptchaConfiguration();
    twoFactor = new subconfigurations_1.TwoFactorConfiguration();
    webPush = new subconfigurations_1.WebPushConfiguration();
    requestSignature = node_crypto_1.default.randomBytes(32).toString("base64");
    jwtSecret = null;
    // header to get the real user ip address
    // X-Forwarded-For for nginx/reverse proxies
    // CF-Connecting-IP for cloudflare
    forwardedFor = null;
    // trusted proxies to get the real user ip address
    // requires a reverse proxy to overwrite X-Forwarded-For, X-Forwarded-Host, X-Forwarded-Proto
    trustedProxies = null;
    abuseIpDbApiKey = null;
    // https://docs.abuseipdb.com/#api-daily-rate-limits
    abuseipdbBlacklistRatelimit = 5;
    abuseipdbConfidenceScoreTreshold = 50;
    ipdataApiKey = null;
    mfaBackupCodeCount = 10;
    statsWorldReadable = true;
    defaultRegistrationTokenExpiration = 1000 * 60 * 60 * 24 * 7; //1 week
    // cdn signed urls
    cdnSignUrls = false;
    cdnSignatureKey = node_crypto_1.default.randomBytes(32).toString("base64");
    cdnSignatureDuration = "24h";
    cdnSignatureIncludeIp = true;
    cdnSignatureIncludeUserAgent = true;
    allowPrivateNetworkRequests = false;
}
exports.SecurityConfiguration = SecurityConfiguration;
//# sourceMappingURL=SecurityConfiguration.js.map