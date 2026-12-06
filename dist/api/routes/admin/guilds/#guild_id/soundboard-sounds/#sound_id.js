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
const AUDIT_KEYS = ["name", "volume", "emoji_id", "emoji_name"];
const loadSound = async (req) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const sound = await database_1.SoundboardSound.findOne({ where: { id: req.params.sound_id, guild_id } });
    if (!sound)
        throw new HTTPError_1.HTTPError("This server has no sound with that ID", 404);
    return { guild_id, sound };
};
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "SoundboardSoundModifySchema",
    description: "Rename a soundboard sound in any server or change its volume and emoji",
}), async (req, res) => {
    const { guild_id, sound } = await loadSound(req);
    const body = req.body;
    if (body.name !== undefined && body.name.trim().length < 2)
        throw new HTTPError_1.HTTPError("Sound names need at least two characters", 400);
    const before = { name: sound.name, volume: sound.volume, emoji_id: sound.emoji_id, emoji_name: sound.emoji_name };
    if (body.name !== undefined)
        sound.name = body.name.trim();
    if (body.volume !== undefined)
        sound.volume = body.volume ?? 1;
    if (body.emoji_id !== undefined || body.emoji_name !== undefined) {
        sound.emoji_id = body.emoji_id || null;
        sound.emoji_name = sound.emoji_id ? null : body.emoji_name?.trim() || null;
    }
    await sound.save();
    const changes = database_1.AuditLog.diff(before, sound, AUDIT_KEYS);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.SOUNDBOARD_SOUND_UPDATE,
            target_id: sound.id,
            changes,
            reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
        });
    await (0, util_1.emitEvent)({ event: "GUILD_SOUNDBOARD_SOUND_UPDATE", guild_id, data: sound.toJSON() });
    res.json({ id: sound.id, name: sound.name, volume: sound.volume, emoji_id: sound.emoji_id, emoji_name: sound.emoji_name });
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Delete a soundboard sound from any server and its audio",
    responses: { 204: {} },
}), async (req, res) => {
    const { guild_id, sound } = await loadSound(req);
    await database_1.SoundboardSound.delete({ id: sound.id, guild_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.SOUNDBOARD_SOUND_DELETE,
        target_id: sound.id,
        changes: database_1.AuditLog.diff(sound, {}, AUDIT_KEYS),
        reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
    });
    await (0, util_1.deleteFile)(`/soundboard-sounds/${sound.id}`).catch(() => undefined);
    await (0, util_1.emitEvent)({ event: "GUILD_SOUNDBOARD_SOUND_DELETE", guild_id, data: { guild_id, sound_id: sound.id } });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#sound_id.js.map