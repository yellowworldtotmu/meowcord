"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const IpGroups_1 = require("@spacebar/util/util/IpGroups");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Who counts toward the accounts per address caps for one address. IPv4 addresses count on their own and IPv6 addresses count per /64. Operators and deleted or disabled accounts don't count.",
    query: { ip: { type: "string", required: true } },
}), async (req, res) => {
    const group = (0, IpGroups_1.ipGroup)(String(req.query.ip ?? ""));
    if (!group)
        throw new HTTPError_1.HTTPError("ip must be an IPv4 or IPv6 address", 400);
    const { registration, login } = util_1.Config.get().automod;
    const [registered, signedIn] = await Promise.all([(0, util_2.accountsRegisteredFrom)(group), (0, util_2.accountsSignedInFrom)(group, login.sessionActiveDays)]);
    const ids = [...new Set([...registered, ...signedIn])].slice(0, 500);
    const users = ids.length
        ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, username: true, discriminator: true, global_name: true, avatar: true, created_at: true } })
        : [];
    const describe = (id) => {
        const user = users.find((entry) => entry.id === id);
        return { id, username: user?.username ?? null, discriminator: user?.discriminator ?? null, global_name: user?.global_name ?? null, avatar: user?.avatar ?? null };
    };
    res.set("Cache-Control", "no-store");
    res.json({
        ip: group.ip,
        group: group.key,
        exempt: (0, util_2.isIpCapExempt)(group.ip),
        registration: { cap: registration.maxAccountsPerIp, count: registered.length, users: registered.slice(0, 200).map(describe) },
        login: { cap: login.maxAccountsPerIp, active_days: login.sessionActiveDays, count: signedIn.length, users: signedIn.slice(0, 200).map(describe) },
    });
});
exports.default = router;
//# sourceMappingURL=ip-caps.js.map