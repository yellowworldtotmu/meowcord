"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ oauth2: ["connections"] }), async (req, res) => {
    const connections = await database_1.ConnectedAccount.find({
        where: {
            user_id: req.user_id,
        },
        select: {
            external_id: true,
            type: true,
            name: true,
            verified: true,
            visibility: true,
            show_activity: true,
            revoked: true,
            token_data: true,
            friend_sync: true,
            integrations: true,
        },
    });
    res.json(connections.map((x) => {
        const dto = new util_1.ConnectedAccountDTO(x, !req.oauth2);
        if (!req.oauth2)
            return dto;
        return {
            id: dto.id,
            name: dto.name,
            type: dto.type,
            revoked: dto.revoked,
            integrations: dto.integrations ?? [],
            verified: dto.verified,
            friend_sync: dto.friend_sync,
            show_activity: dto.show_activity,
            two_way_link: dto.two_way_link,
            visibility: dto.visibility,
        };
    }));
});
exports.default = router;
//# sourceMappingURL=index.js.map