"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federationRelay_1 = require("@spacebar/api/util/utility/federationRelay");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "Get mutual relationships",
    responses: {
        200: { body: "UserRelationsResponse" },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const target = await database_1.User.findOneOrFail({ where: { id: req.params.user_id }, select: { id: true, federated_instance: true } });
    const relayed = target.federated_instance ? await (0, federationRelay_1.remoteMutualFriends)(req.user_id, target.id) : [];
    const ids = await (0, federationRelay_1.mutualFriendIds)(req.user_id, target.id, relayed);
    const mutual_relations = [];
    for (const id of ids) {
        const user = await database_1.User.getPublicUser(id);
        mutual_relations.push({ id: user.id, username: user.username, avatar: user.avatar, discriminator: user.discriminator, public_flags: user.public_flags });
    }
    res.json(mutual_relations);
});
exports.default = router;
//# sourceMappingURL=relationships.js.map