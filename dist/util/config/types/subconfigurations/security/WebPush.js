"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebPushConfiguration = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const vapidKeys = () => {
    const ecdh = node_crypto_1.default.createECDH("prime256v1");
    ecdh.generateKeys();
    return {
        publicKey: ecdh.getPublicKey().toString("base64url"),
        privateKey: ecdh.getPrivateKey().toString("base64url"),
    };
};
class WebPushConfiguration {
    enabled = true;
    subject = null;
    vapidPublicKey;
    vapidPrivateKey;
    constructor() {
        const keys = vapidKeys();
        this.vapidPublicKey = keys.publicKey;
        this.vapidPrivateKey = keys.privateKey;
    }
}
exports.WebPushConfiguration = WebPushConfiguration;
//# sourceMappingURL=WebPush.js.map