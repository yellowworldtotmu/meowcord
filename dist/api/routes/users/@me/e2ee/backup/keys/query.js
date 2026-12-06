"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_backup_keys_query", 120, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeBackupKeysQuerySchema",
    responses: { 200: { body: "E2eeBackupKeysResponse" }, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { message_ids } = req.body;
    if (!Array.isArray(message_ids) || message_ids.length > 100 || !message_ids.every((id) => typeof id === "string" && /^\d{1,20}$/.test(id)))
        throw util_1.E2eeErrors.INVALID_BACKUP;
    const rows = message_ids.length ? await database_1.E2eeBackupKey.find({ where: { user_id: req.user_id, message_id: (0, typeorm_1.In)(message_ids) } }) : [];
    res.json({
        keys: rows.map((r) => ({ message_id: r.message_id, enc: r.enc, wrapped: r.wrapped })),
    });
});
exports.default = router;
//# sourceMappingURL=query.js.map