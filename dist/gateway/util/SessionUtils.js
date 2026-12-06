"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.genSessionId = genSessionId;
exports.genVoiceToken = genVoiceToken;
const node_crypto_1 = require("node:crypto");
function genSessionId() {
    return genRanHex(32);
}
function genVoiceToken() {
    return genRanHex(16);
}
function genRanHex(size) {
    return (0, node_crypto_1.randomBytes)(Math.ceil(size / 2))
        .toString("hex")
        .slice(0, size);
}
//# sourceMappingURL=SessionUtils.js.map