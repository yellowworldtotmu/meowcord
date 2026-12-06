"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        count: {
            type: "number",
            description: "The number of registration tokens to generate. Defaults to 1.",
        },
        length: {
            type: "number",
            description: "The length of each registration token. Defaults to 255.",
        },
    },
    right: "CREATE_REGISTRATION_TOKENS",
    responses: { 200: { body: "GenerateRegistrationTokensResponse" } },
    spacebarOnly: true,
}), async (req, res) => {
    const count = req.query.count ? parseInt(req.query.count) : 1;
    const length = req.query.length ? parseInt(req.query.length) : 255;
    if (!Number.isSafeInteger(count) || count < 1 || count > 1000)
        throw new HTTPError_1.HTTPError("count must be between 1 and 1000", 400);
    if (!Number.isSafeInteger(length) || length < 16 || length > 255)
        throw new HTTPError_1.HTTPError("length must be between 16 and 255", 400);
    const tokens = [];
    for (let i = 0; i < count; i++) {
        const token = database_1.ValidRegistrationToken.create({
            token: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", length),
            expires_at: new Date(Date.now() + util_1.Config.get().security.defaultRegistrationTokenExpiration),
        });
        tokens.push(token);
    }
    // Why are these options used, exactly?
    await database_1.ValidRegistrationToken.save(tokens, {
        chunk: 1000,
        reload: false,
        transaction: false,
    });
    const ret = req.query.include_url ? tokens.map((x) => `${util_1.Config.get().general.frontPage}/register?token=${x.token}`) : tokens.map((x) => x.token);
    if (req.query.plain)
        return res.send(ret.join("\n"));
    return res.json({ tokens: ret });
});
exports.default = router;
//# sourceMappingURL=generate-registration-tokens.js.map