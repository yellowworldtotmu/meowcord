"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: connection update schema
router.patch("/", (0, middlewares_1.route)({ requestBody: "ConnectionUpdateSchema" }), async (req, res) => {
    const { connection_name, connection_id } = req.params;
    const body = req.body;
    const connection = await database_1.ConnectedAccount.findOne({
        where: {
            user_id: req.user_id,
            external_id: connection_id,
            type: connection_name,
        },
        select: {
            external_id: true,
            type: true,
            name: true,
            verified: true,
            visibility: true,
            show_activity: true,
            revoked: true,
            friend_sync: true,
            integrations: true,
        },
    });
    if (!connection)
        throw util_1.DiscordApiErrors.UNKNOWN_CONNECTION;
    // TODO: do we need to do anything if the connection is revoked?
    if (typeof body.visibility === "boolean")
        //@ts-expect-error For some reason the client sends this as a boolean, even tho docs say its a number?
        body.visibility = body.visibility ? 1 : 0;
    if (typeof body.show_activity === "boolean")
        //@ts-expect-error For some reason the client sends this as a boolean, even tho docs say its a number?
        body.show_activity = body.show_activity ? 1 : 0;
    if (typeof body.metadata_visibility === "boolean")
        //@ts-expect-error For some reason the client sends this as a boolean, even tho docs say its a number?
        body.metadata_visibility = body.metadata_visibility ? 1 : 0;
    connection.assign(req.body);
    await database_1.ConnectedAccount.update({
        user_id: req.user_id,
        external_id: connection_id,
        type: connection_name,
    }, connection);
    res.json(connection.toJSON());
});
router.post("/", (0, middlewares_1.route)({ responses: { 200: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { connection_name, connection_id } = req.params;
    if (connection_name !== "domain")
        throw util_1.DiscordApiErrors.UNKNOWN_CONNECTION;
    const domain = util_2.DomainConnection.normalize(decodeURIComponent(connection_id));
    if (!domain)
        throw (0, util_1.FieldErrors)({
            domain: { code: "DOMAIN_INVALID", message: "Enter a valid domain, like example.com." },
        });
    const existing = await database_1.ConnectedAccount.findOne({
        where: { user_id: req.user_id, type: "domain", external_id: domain },
    });
    if (existing)
        return res.json(existing.toJSON());
    const proof = util_2.DomainConnection.proof(req.user_id, domain);
    if (!(await util_2.DomainConnection.verify(domain, proof)))
        throw new util_2.ResponseError(400, {
            message: "Invalid Form Body",
            code: 50035,
            errors: {
                domain: {
                    _errors: [
                        {
                            code: "DOMAIN_VERIFICATION_FAILED",
                            message: "We couldn't verify this domain. Check the record and try again in a few minutes.",
                        },
                    ],
                },
            },
            proof,
        });
    const account = database_1.ConnectedAccount.create({
        user_id: req.user_id,
        type: "domain",
        external_id: domain,
        name: domain,
        verified: true,
        visibility: 1,
        metadata_visibility: 1,
    });
    await account.save();
    await (0, util_1.emitEvent)({
        event: "USER_CONNECTIONS_UPDATE",
        data: { ...account, token_data: undefined },
        user_id: req.user_id,
    });
    res.json(account.toJSON());
});
router.delete("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { connection_name, connection_id } = req.params;
    const account = await database_1.ConnectedAccount.findOneOrFail({
        where: {
            user_id: req.user_id,
            external_id: connection_id,
            type: connection_name,
        },
    });
    await Promise.all([
        database_1.ConnectedAccount.remove(account),
        (0, util_1.emitEvent)({
            event: "USER_CONNECTIONS_UPDATE",
            data: account,
            user_id: req.user_id,
        }),
    ]);
    return res.sendStatus(200);
});
exports.default = router;
//# sourceMappingURL=index.js.map