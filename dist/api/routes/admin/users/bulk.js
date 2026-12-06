"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BULK_SELECTION_LIMIT = void 0;
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
exports.BULK_SELECTION_LIMIT = 5000;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: `The ids of every account matching a user search, newest first, at most ${exports.BULK_SELECTION_LIMIT}. Takes the same q, ip, filter and origin as the user search.`,
    query: {
        q: { type: "string", required: false },
        ip: { type: "string", required: false },
        filter: { type: "string", required: false },
        origin: { type: "string", required: false },
    },
}), async (req, res) => {
    const [users, total] = await (0, index_1.userSearchQuery)(req).select(["user.id", "user.created_at"]).take(exports.BULK_SELECTION_LIMIT).getManyAndCount();
    res.json({ total, ids: users.map((user) => user.id), truncated: total > users.length });
});
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminUsersBulkSchema",
    description: `Delete or disable up to ${util_1.BULK_ACCOUNT_LIMIT} accounts, optionally deleting every message they sent. Deleting needs MANAGE_USERS. Your own account and staff at or above your own role are skipped.`,
}), async (req, res) => {
    const body = req.body;
    const ids = [...new Set(body.user_ids)];
    if (!ids.length || ids.length > util_1.BULK_ACCOUNT_LIMIT)
        throw new HTTPError_1.HTTPError(`Choose between 1 and ${util_1.BULK_ACCOUNT_LIMIT} accounts`, 400);
    if (ids.some((id) => !/^\d{1,20}$/.test(id) || BigInt(id) > 9223372036854775807n))
        throw new HTTPError_1.HTTPError("user_ids must be user ids", 400);
    if (body.action === "delete" && !req.rights.has("MANAGE_USERS"))
        throw new HTTPError_1.HTTPError("Deleting accounts needs the MANAGE_USERS right", 403);
    if (body.delete_messages && body.action === "disable" && !req.rights.has("MANAGE_MESSAGES"))
        throw new HTTPError_1.HTTPError("Deleting their messages needs the MANAGE_MESSAGES right", 403);
    const reason = body.reason?.trim() || `Bulk ${body.action === "delete" ? "deleted" : "disabled"} from the admin dashboard by ${req.user?.username ?? req.user_id}`;
    const result = await (0, util_1.bulkRemoveAccounts)({
        user_ids: ids,
        action: body.action,
        delete_messages: !!body.delete_messages,
        ban: !!body.ban,
        reason,
        actor_id: req.user_id,
        actor_is_operator: req.rights.has("OPERATOR"),
        actor_rights: req.rights.bitfield,
    });
    console.log(`[Admin] User ${req.user_id} bulk ${body.action === "delete" ? "deleted" : "disabled"} ${result.processed.length} account(s), skipped ${result.skipped.length}, deleted ${result.messages_deleted} message(s): ${result.processed.join(", ")}`);
    res.json(result);
});
exports.default = router;
//# sourceMappingURL=bulk.js.map