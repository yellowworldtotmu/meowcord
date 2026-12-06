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
const loadEmoji = async (req) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const emoji = await database_1.Emoji.findOne({ where: { id: req.params.emoji_id, guild_id } });
    if (!emoji)
        throw new HTTPError_1.HTTPError("This server has no emoji with that ID", 404);
    if (emoji.managed)
        throw new HTTPError_1.HTTPError("This emoji belongs to an integration, so change it there", 400);
    return { guild_id, emoji };
};
const emitEmojis = async (guild_id) => (0, util_1.emitEvent)({ event: "GUILD_EMOJIS_UPDATE", guild_id, data: { guild_id, emojis: await database_1.Emoji.find({ where: { guild_id } }) } });
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminGuildEmojiUpdateSchema",
    description: "Rename a custom emoji in any server",
}), async (req, res) => {
    const { guild_id, emoji } = await loadEmoji(req);
    const body = req.body;
    const before = { name: emoji.name };
    emoji.name = body.name;
    await emoji.save();
    const changes = database_1.AuditLog.diff(before, emoji, ["name"]);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.EMOJI_UPDATE,
            target_id: emoji.id,
            changes,
            reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
        });
    await emitEmojis(guild_id);
    res.json({ id: emoji.id, name: emoji.name });
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Delete a custom emoji from any server and its image",
    responses: { 204: {} },
}), async (req, res) => {
    const { guild_id, emoji } = await loadEmoji(req);
    await database_1.Emoji.delete({ id: emoji.id, guild_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.EMOJI_DELETE,
        target_id: emoji.id,
        changes: database_1.AuditLog.diff(emoji, {}, ["name"]),
        reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
    });
    await (0, util_1.deleteFile)(`/emojis/${emoji.id}`).catch(() => undefined);
    await emitEmojis(guild_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#emoji_id.js.map