"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const router = (0, express_1.Router)({ mergeParams: true });
const BATCH = 1000;
const SCAN_LIMIT = 10000;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Scan up to 10000 accounts after `after` (an id) for usernames or display names the automod rules or the blocked name words would refuse",
    query: { after: { type: "string", required: false } },
}), async (req, res) => {
    let after = /^\d{1,20}$/.test(String(req.query.after ?? "")) ? String(req.query.after) : "0";
    const matches = [];
    let scanned = 0;
    let done = false;
    while (scanned < SCAN_LIMIT) {
        const users = await database_1.User.find({
            where: { id: (0, typeorm_1.MoreThan)(after), deleted: false, federated_instance: (0, typeorm_1.IsNull)() },
            select: { id: true, username: true, discriminator: true, global_name: true, avatar: true, disabled: true, bot: true, created_at: true },
            order: { id: "ASC" },
            take: BATCH,
        });
        scanned += users.length;
        for (const user of users) {
            for (const field of ["username", "global_name"]) {
                const value = user[field];
                const block = value ? (0, IdentityModeration_1.findIdentityNameBlock)(value) : null;
                if (!block)
                    continue;
                matches.push({
                    id: user.id,
                    username: user.username,
                    discriminator: user.discriminator,
                    global_name: user.global_name ?? null,
                    avatar: user.avatar ?? null,
                    disabled: user.disabled,
                    bot: user.bot,
                    created_at: user.created_at,
                    field,
                    rule: block.rule,
                    list: block.list,
                    term: block.term,
                });
                break;
            }
        }
        if (users.length < BATCH) {
            done = true;
            break;
        }
        after = users[users.length - 1].id;
    }
    res.json({ users: matches, scanned, next: done ? null : after });
});
router.post("/disable", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminAutomodUsersSchema",
    description: "Disable accounts and sign them out everywhere",
}), async (req, res) => {
    const { user_ids } = req.body;
    const users = await database_1.User.find({ where: { id: (0, typeorm_1.In)(user_ids) }, select: { id: true, rights: true } });
    if (users.some((user) => user.id === req.user_id))
        throw new HTTPError_1.HTTPError("You can't disable your own account", 400);
    const allowed = users.filter((user) => (0, util_1.canActOn)({ id: req.user_id, rights: req.rights.bitfield }, user));
    if (allowed.length)
        await database_1.User.update({ id: (0, typeorm_1.In)(allowed.map((user) => user.id)) }, (0, util_1.staffDisableColumns)());
    for (const user of allowed)
        await (0, util_1.revokeUserSessions)(user.id, "Account disabled");
    res.json({ disabled: allowed.map((user) => user.id) });
});
exports.default = router;
//# sourceMappingURL=names.js.map