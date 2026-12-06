"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "ConnectionCallbackSchema",
    authentication: "never",
}), async (req, res) => {
    const { connection_name } = req.params;
    const connection = util_1.ConnectionStore.connections.get(connection_name);
    if (!connection)
        throw (0, util_1.FieldErrors)({
            provider_id: {
                code: "BASE_TYPE_CHOICES",
                message: req.t("common:field.BASE_TYPE_CHOICES", {
                    types: Array.from(util_1.ConnectionStore.connections.keys()).join(", "),
                }),
            },
        });
    if (!connection.settings.enabled)
        throw (0, util_1.FieldErrors)({
            provider_id: {
                message: "This connection has been disabled server-side.",
            },
        });
    const body = req.body;
    const userId = connection.getUserId(body.state);
    const connectedAccnt = await connection.handleCallback(body);
    // whether we should emit a connections update event, only used when a connection doesnt already exist
    if (connectedAccnt)
        await (0, util_1.emitEvent)({
            event: "USER_CONNECTIONS_UPDATE",
            data: { ...connectedAccnt, token_data: undefined },
            user_id: userId,
        });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=callback.js.map