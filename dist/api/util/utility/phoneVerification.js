"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PhoneVerification = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const util_1 = require("@spacebar/util");
const mfa_1 = require("./mfa");
const TTL = 10 * 60 * 1000;
const codes = new Map();
exports.PhoneVerification = {
    normalize(phone) {
        const normalized = typeof phone === "string" ? phone.replace(/[\s().-]/g, "") : "";
        if (!/^\+[1-9]\d{6,14}$/.test(normalized))
            throw (0, util_1.FieldErrors)({
                phone: { code: "PHONE_NUMBER_INVALID", message: "Invalid phone number" },
            });
        return normalized;
    },
    send(phone, user_id) {
        const now = Date.now();
        for (const [key, entry] of codes)
            if (entry.expires < now)
                codes.delete(key);
        const code = node_crypto_1.default.randomInt(0, 1_000_000).toString().padStart(6, "0");
        codes.set(phone, { code, user_id, expires: now + TTL, attempts: 0 });
        console.log(`[SMS] no sms provider configured, verification code for ${phone}${user_id ? ` (user ${user_id})` : ""} is ${code}`);
    },
    verify(phone, code, user_id) {
        const entry = codes.get(phone);
        if (!entry || entry.expires < Date.now() || (entry.user_id && user_id && entry.user_id !== user_id))
            return undefined;
        if (typeof code !== "string" || entry.code !== code.replace(/\s/g, "")) {
            if (++entry.attempts >= 5)
                codes.delete(phone);
            return undefined;
        }
        codes.delete(phone);
        return (0, mfa_1.signTicket)({ typ: "phone", uid: entry.user_id ?? user_id, phone }, TTL / 1000);
    },
    readToken(token, user_id) {
        const decoded = (0, mfa_1.readTicket)(token, "phone");
        if (!decoded?.phone || (decoded.uid && decoded.uid !== user_id))
            return undefined;
        return decoded.phone;
    },
};
//# sourceMappingURL=phoneVerification.js.map