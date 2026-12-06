"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_backup_keys", 120, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeBackupKeysUploadSchema",
    responses: { 204: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { keys } = req.body;
    if (!Array.isArray(keys) || keys.length > 100)
        throw util_1.E2eeErrors.INVALID_BACKUP;
    const valid = keys.every((k) => typeof k.message_id === "string" &&
        /^\d{1,20}$/.test(k.message_id) &&
        !!(0, util_1.decodeKey)(k.enc, 32) &&
        typeof k.wrapped === "string" &&
        /^[A-Za-z0-9_-]{1,128}$/.test(k.wrapped));
    if (!valid || new Set(keys.map((k) => k.message_id)).size !== keys.length)
        throw util_1.E2eeErrors.INVALID_BACKUP;
    if (!keys.length)
        return res.sendStatus(204);
    await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        if (!(await manager.findOne(database_1.E2eeKeyBackup, { where: { user_id: req.user_id }, select: { user_id: true } })))
            throw util_1.E2eeErrors.NO_BACKUP;
        const messages = await database_1.Message.find({
            where: { id: (0, typeorm_1.In)(keys.map((k) => k.message_id)), encrypted: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
            select: { id: true, channel_id: true },
        });
        const channels = [...new Set(messages.map((m) => m.channel_id))];
        const member = channels.length
            ? await database_1.Recipient.find({
                where: { user_id: req.user_id, channel_id: (0, typeorm_1.In)(channels) },
                select: { channel_id: true },
            })
            : [];
        const allowed = new Set(member.map((r) => r.channel_id));
        const known = new Set(messages.filter((m) => allowed.has(m.channel_id)).map((m) => m.id));
        const remote = keys.filter((k) => !messages.some((m) => m.id === k.message_id)).map((k) => k.message_id);
        const mirrored = remote.length ? await database_1.FederatedObject.find({ where: { local_id: (0, typeorm_1.In)(remote) }, select: { local_id: true, instance: true } }) : [];
        if (mirrored.length) {
            const hosts = await database_1.Recipient.createQueryBuilder("recipient")
                .innerJoin(database_1.Channel, "channel", "channel.id = recipient.channel_id")
                .select("DISTINCT channel.federated_instance", "instance")
                .where("recipient.user_id = :user_id", { user_id: req.user_id })
                .andWhere("channel.federated_instance IS NOT NULL")
                .andWhere("channel.type IN (:...types)", { types: [schemas_1.ChannelType.DM, schemas_1.ChannelType.GROUP_DM] })
                .getRawMany();
            const instances = new Set(hosts.map((row) => row.instance));
            for (const object of mirrored)
                if (instances.has(object.instance))
                    known.add(object.local_id);
        }
        const rows = keys
            .filter((k) => known.has(k.message_id))
            .map((k) => ({
            user_id: req.user_id,
            message_id: k.message_id,
            enc: k.enc,
            wrapped: k.wrapped,
            created_at: new Date(),
        }));
        if (rows.length)
            await manager.upsert(database_1.E2eeBackupKey, rows, ["user_id", "message_id"]);
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map