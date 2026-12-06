"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.captchaKeyFrom = captchaKeyFrom;
exports.capEndpoint = capEndpoint;
exports.capContextEndpoint = capContextEndpoint;
exports.captchaEnabled = captchaEnabled;
exports.capSitekey = capSitekey;
exports.verifyCaptcha = verifyCaptcha;
exports.checkCaptcha = checkCaptcha;
exports.registrationCapEndpoint = registrationCapEndpoint;
exports.checkRegistrationCaptcha = checkRegistrationCaptcha;
const util_1 = require("@spacebar/util");
function captchaKeyFrom(req) {
    return req.get("X-Captcha-Key") || req.body?.captcha_key;
}
const CORE_ENDPOINT = "/api/v9/auth/cap/";
function capEndpoint() {
    const { capMode, sitekey, secret, instance } = util_1.Config.get().security.captcha;
    if (capMode !== "standalone")
        return CORE_ENDPOINT;
    if (!sitekey || !secret || !instance)
        return null;
    return `${instance.replace(/\/+$/, "")}/${encodeURIComponent(sitekey)}/`;
}
function capContextEndpoint(context) {
    const endpoint = capEndpoint();
    if (endpoint !== CORE_ENDPOINT || context === "register")
        return endpoint;
    return `${CORE_ENDPOINT}${context}/`;
}
function captchaEnabled() {
    return util_1.Config.get().security.captcha.enabled && !!capEndpoint();
}
function capSitekey() {
    return capEndpoint() === CORE_ENDPOINT ? "fosscord" : util_1.Config.get().security.captcha.sitekey;
}
const verifyCap = async (response, secret) => {
    const res = await fetch(`${capEndpoint()}siteverify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, response }),
        signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (!res)
        return { success: false, "error-codes": ["captcha-unreachable"] };
    const body = (await res.json().catch(() => ({})));
    if (res.ok && body.success === true)
        return { success: true };
    return {
        success: false,
        "error-codes": body["error-codes"] ?? [body.error ?? "invalid-input-response"],
    };
};
async function verifyCaptcha(response, consume = true, context = "register") {
    const endpoint = capEndpoint();
    if (!endpoint)
        throw new Error("Cap Standalone is not configured. It needs a server URL, site key and secret.");
    if (endpoint === CORE_ENDPOINT) {
        const { consumeRegistrationToken, registrationTokenAvailable } = await import("./localCap.js");
        return { success: await (consume ? consumeRegistrationToken(response, context) : registrationTokenAvailable(response, context)) };
    }
    return verifyCap(response, util_1.Config.get().security.captcha.secret);
}
const challenge = (codes) => ({
    captcha_key: codes,
    captcha_sitekey: capSitekey(),
    captcha_service: "cap",
});
async function checkCaptcha(required, response, context = "register") {
    if (!required || !captchaEnabled())
        return null;
    if (!response || typeof response !== "string" || response.length > 512)
        return challenge(["captcha-required"]);
    const verify = await verifyCaptcha(response, true, context);
    return verify.success ? null : challenge(verify["error-codes"] ?? ["invalid-input-response"]);
}
function registrationCapEndpoint() {
    const endpoint = capEndpoint();
    if (!endpoint)
        throw new Error("Cap Standalone needs its server URL, site key and secret before signup can verify accounts");
    return endpoint;
}
async function checkRegistrationCaptcha(response, consume = true) {
    if (!util_1.Config.get().register.requireCaptcha)
        return null;
    registrationCapEndpoint();
    if (!response || typeof response !== "string" || response.length > 512)
        return challenge(["captcha-required"]);
    const verified = await verifyCaptcha(response, consume);
    return verified.success ? null : challenge(verified["error-codes"] ?? ["invalid-input-response"]);
}
//# sourceMappingURL=captcha.js.map