"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const AUDIT_KEYS = ["name", "description", "tags"];
const loadSticker = async (req) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const sticker = await database_1.Sticker.findOne({ where: { id: req.params.sticker_id, guild_id } });
    if (!sticker)
        throw new HTTPError_1.HTTPError("This server has no sticker with that ID", 404);
    return { guild_id, sticker };
};
const emitStickers = async (guild_id) => (0, util_1.emitEvent)({ event: "GUILD_STICKERS_UPDATE", guild_id, data: { guild_id, stickers: await database_1.Sticker.find({ where: { guild_id } }) } });
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminGuildStickerUpdateSchema",
    description: "Rename a sticker in any server or change its description and tags",
}), async (req, res) => {
    const { guild_id, sticker } = await loadSticker(req);
    const body = req.body;
    if (body.name !== undefined && body.name.trim().length < 2)
        throw new HTTPError_1.HTTPError("Sticker names need at least two characters", 400);
    if (body.tags !== undefined && !body.tags.trim())
        throw new HTTPError_1.HTTPError("Give the sticker at least one tag", 400);
    const before = { name: sticker.name, description: sticker.description, tags: sticker.tags };
    if (body.name !== undefined)
        sticker.name = body.name.trim();
    if (body.description !== undefined)
        sticker.description = body.description?.trim() || undefined;
    if (body.tags !== undefined)
        sticker.tags = body.tags.trim();
    await sticker.save();
    const changes = database_1.AuditLog.diff(before, sticker, AUDIT_KEYS);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.STICKER_UPDATE,
            target_id: sticker.id,
            changes,
            reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
        });
    await emitStickers(guild_id);
    res.json({ id: sticker.id, name: sticker.name, description: sticker.description ?? null, tags: sticker.tags ?? "" });
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Delete a sticker from any server and its image",
    responses: { 204: {} },
}), async (req, res) => {
    const { guild_id, sticker } = await loadSticker(req);
    await database_1.Sticker.delete({ id: sticker.id, guild_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.STICKER_DELETE,
        target_id: sticker.id,
        changes: database_1.AuditLog.diff(sticker, {}, AUDIT_KEYS),
        reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
    });
    await (0, util_1.deleteFile)(`/stickers/${sticker.id}`).catch(() => undefined);
    await emitStickers(guild_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#sticker_id.js.map