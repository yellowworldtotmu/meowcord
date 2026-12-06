"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const used = new Map();
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), async (req, res) => {
    const ticket = req.body?.ticket;
    const decoded = (0, util_1.readTicket)(ticket, "ra_login");
    if (!decoded?.uid || !decoded.pk || used.has(ticket))
        throw new util_1.ResponseError(400, { message: "Invalid remote auth ticket", code: 10061 });
    const now = Date.now();
    for (const [key, exp] of used)
        if (exp < now)
            used.delete(key);
    used.set(ticket, (decoded.exp ?? 0) * 1000);
    const user = await database_1.User.findOne({
        where: { id: decoded.uid },
        select: { id: true, disabled: true, deleted: true },
    });
    if (!user || user.disabled || user.deleted)
        throw new util_1.ResponseError(400, { message: "Invalid remote auth ticket", code: 10061 });
    const key = node_crypto_1.default.createPublicKey({
        key: Buffer.from(decoded.pk, "base64"),
        format: "der",
        type: "spki",
    });
    const token = await (0, util_2.generateCompactToken)(user.id);
    const encrypted_token = node_crypto_1.default.publicEncrypt({ key, padding: node_crypto_1.default.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, Buffer.from(token)).toString("base64");
    res.json({ encrypted_token });
});
exports.default = router;
//# sourceMappingURL=login.js.map