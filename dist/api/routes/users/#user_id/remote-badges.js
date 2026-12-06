"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federationIds_1 = require("@spacebar/api/util/utility/federationIds");
const federationShadows_1 = require("@spacebar/api/util/utility/federationShadows");
const remoteBadges_1 = require("@spacebar/api/util/utility/remoteBadges");
const router = (0, express_1.Router)({ mergeParams: true });
const load = (id) => database_1.User.findOne({ where: { id }, select: { id: true, federated_instance: true, remote_badges: true } });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "The badges a user's home instance gave them, for users from other instances. They are shown apart from this instance's badges, and staff badges come without their icon.",
}), async (req, res) => {
    const user_id = req.params.user_id === "@me" ? req.user_id : req.params.user_id;
    if (!/^\d{1,20}$/.test(user_id))
        return res.json({ instance: null, badges: [] });
    let user = await load(user_id);
    if (!user?.federated_instance)
        return res.json({ instance: null, badges: [] });
    if (util_1.Config.get().federation.enabled) {
        const canonical = (await (0, federationIds_1.canonicalIds)([user.id])).get(user.id);
        if (canonical && (await (0, federationShadows_1.refreshRemoteProfile)(user.id, canonical).catch(() => false)))
            user = (await load(user_id)) ?? user;
    }
    const instance = user.federated_instance;
    res.json({ instance, badges: (0, remoteBadges_1.remoteBadgeView)(instance, user.remote_badges) });
});
exports.default = router;
//# sourceMappingURL=remote-badges.js.map