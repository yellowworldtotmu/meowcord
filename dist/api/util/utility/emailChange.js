"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailChange = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const tokenEquals_1 = require("./tokenEquals");
const TTL = 10 * 60 * 1000;
const codes = new Map();
const tokens = new Map();
exports.EmailChange = {
    createCode(user_id) {
        const code = node_crypto_1.default.randomInt(0, 1_000_000).toString().padStart(6, "0");
        codes.set(user_id, { code, expires: Date.now() + TTL, attempts: 0 });
        return code;
    },
    verifyCode(user_id, code) {
        const entry = codes.get(user_id);
        if (!entry || entry.expires < Date.now())
            return undefined;
        if (!(0, tokenEquals_1.tokenEquals)(code.trim(), entry.code)) {
            if (++entry.attempts >= 5)
                codes.delete(user_id);
            return undefined;
        }
        codes.delete(user_id);
        const token = node_crypto_1.default.randomBytes(24).toString("base64url");
        tokens.set(user_id, { token, expires: Date.now() + TTL });
        return token;
    },
    consumeToken(user_id, token) {
        const entry = tokens.get(user_id);
        if (!entry || entry.expires < Date.now() || !(0, tokenEquals_1.tokenEquals)(token, entry.token))
            return false;
        tokens.delete(user_id);
        return true;
    },
};
//# sourceMappingURL=emailChange.js.map