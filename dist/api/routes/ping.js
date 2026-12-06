"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "InstancePingResponse",
        },
    },
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    const { general } = util_1.Config.get();
    res.send({
        ping: "pong!",
        instance: {
            id: general.instanceId,
            name: general.instanceName,
            description: general.instanceDescription,
            image: general.image,
            correspondenceEmail: general.correspondenceEmail,
            correspondenceUserID: general.correspondenceUserID,
            frontPage: general.frontPage,
            tosPage: general.tosPage,
        },
    });
});
exports.default = router;
//# sourceMappingURL=ping.js.map