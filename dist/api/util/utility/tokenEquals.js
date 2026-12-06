"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenEquals = tokenEquals;
const node_crypto_1 = require("node:crypto");
function tokenEquals(given, expected) {
    if (typeof given !== "string" || typeof expected !== "string")
        return false;
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
}
//# sourceMappingURL=tokenEquals.js.map