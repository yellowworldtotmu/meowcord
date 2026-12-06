"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: this route is only used for spotify, twitch, and youtube. (battlenet seems to be able to PUT, maybe others also)
// spotify is disabled here because it cant be used
const ALLOWED_CONNECTIONS = ["twitch", "youtube"];
// NOTE: this route has not been extensively tested, as the required connections are not implemented as of writing
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { connection_name, connection_id } = req.params;
    const connection = util_1.ConnectionStore.connections.get(connection_name);
    if (!ALLOWED_CONNECTIONS.includes(connection_name) || !connection)
        throw (0, util_1.FieldErrors)({
            provider_id: {
                code: "BASE_TYPE_CHOICES",
                message: req.t("common:field.BASE_TYPE_CHOICES", {
                    types: ALLOWED_CONNECTIONS.join(", "),
                }),
            },
        });
    if (!connection.settings.enabled)
        throw (0, util_1.FieldErrors)({
            provider_id: {
                message: "This connection has been disabled server-side.",
            },
        });
    const connectedAccount = await database_1.ConnectedAccount.findOne({
        where: {
            type: connection_name,
            external_id: connection_id,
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
    if (!connectedAccount)
        throw util_1.DiscordApiErrors.UNKNOWN_CONNECTION;
    if (connectedAccount.revoked)
        throw util_1.DiscordApiErrors.CONNECTION_REVOKED;
    if (!connectedAccount.token_data)
        throw new util_1.ApiError("No token data", 0, 400);
    let access_token = connectedAccount.token_data.access_token;
    const { expires_at, expires_in, fetched_at } = connectedAccount.token_data;
    if ((expires_at && expires_at < Date.now()) || (expires_in && fetched_at + expires_in * 1000 < Date.now())) {
        if (!(connection instanceof util_1.RefreshableConnection))
            throw new util_1.ApiError("Access token expired", 0, 400);
        const tokenData = await connection.refresh(connectedAccount);
        access_token = tokenData.access_token;
    }
    res.json({ access_token });
});
exports.default = router;
//# sourceMappingURL=access-token.js.map