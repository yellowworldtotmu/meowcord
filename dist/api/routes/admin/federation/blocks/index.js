"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "This instance's own federation blocks, on top of the registry's" }), async (req, res) => {
    res.json(await database_1.FederationBlock.find({ order: { created_at: "DESC" } }));
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminFederationBlockSchema",
    description: "Block an instance by id, or a server or user by canonical id",
}), async (req, res) => {
    const body = req.body;
    const target = body.target.trim().toLowerCase();
    if (body.kind === "instance" ? !(0, util_1.isInstanceId)(target) : !(0, util_1.parseCanonicalId)(target))
        throw new HTTPError_1.HTTPError(body.kind === "instance" ? "Use an instance id such as meow.example" : "Use a canonical id such as @123@meow.example", 400);
    if (await database_1.FederationBlock.exists({ where: { kind: body.kind, target } }))
        throw new HTTPError_1.HTTPError("That's already blocked", 409);
    const block = await database_1.FederationBlock.create({
        id: util_1.Snowflake.generate(),
        kind: body.kind,
        target,
        reason: body.reason?.trim() ?? "",
        created_at: new Date(),
        created_by: req.user_id,
    }).save();
    (0, federation_1.invalidateDirectory)();
    (0, federationNetwork_1.invalidateTrust)();
    res.status(201).json(block);
});
exports.default = router;
//# sourceMappingURL=index.js.map