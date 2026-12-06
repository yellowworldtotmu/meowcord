"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const boundedUpload_1 = require("@spacebar/api/util/utility/boundedUpload");
const tokenEquals_1 = require("@spacebar/api/util/utility/tokenEquals");
const Interaction_1 = require("@spacebar/api/util/handlers/Interaction");
const router = (0, express_1.Router)({ mergeParams: true });
const upload = (0, boundedUpload_1.boundedMessageUpload)();
const pendingFor = async (req) => {
    const interaction = await (0, util_1.findInteraction)(req.params.interaction_id);
    if (!interaction || !(0, tokenEquals_1.tokenEquals)(interaction.token, req.params.interaction_token))
        throw util_1.DiscordApiErrors.UNKNOWN_INTERACTION;
    if (interaction.acknowledged)
        throw new util_1.ApiError("Interaction has already been acknowledged.", 40060, 400);
    return interaction;
};
router.post("/", async (req, _res, next) => {
    await pendingFor(req);
    next();
}, upload, middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    stripNulls: true,
    requestBody: "InteractionCallbacksSchema",
    authentication: "never",
    query: {
        with_response: {
            type: "boolean",
            required: false,
            description: "Whether to return the interaction callback response",
        },
    },
}), async (req, res) => {
    const interaction = await pendingFor(req);
    const response = await (0, Interaction_1.processInteractionCallback)(interaction, req.body, req.files ?? []);
    if (req.query.with_response !== "true")
        return res.sendStatus(204);
    return res.json(response);
});
exports.default = router;
//# sourceMappingURL=callback.js.map