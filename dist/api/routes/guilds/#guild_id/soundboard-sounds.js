"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_SOUNDS = 48;
const MAX_SOUND_BYTES = 512 * 1024;
const canManage = async (req, sound) => {
    const permission = await (0, util_1.getPermission)(req.user_id, req.params.guild_id);
    if (permission.has("CREATE_GUILD_EXPRESSIONS") && (!sound || sound.user_id === req.user_id))
        return true;
    return permission.hasWithMfa("MANAGE_EMOJIS_AND_STICKERS");
};
const findSound = async (guild_id, sound_id) => {
    const sound = await database_1.SoundboardSound.findOne({
        where: { id: sound_id, guild_id },
        relations: { user: true },
    });
    if (!sound)
        throw new HTTPError_1.HTTPError("Unknown Soundboard Sound", 404);
    return sound;
};
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const items = await database_1.SoundboardSound.find({
        where: { guild_id },
        relations: { user: true },
        order: { id: "ASC" },
    });
    res.json({ items });
});
router.get("/:sound_id", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sound_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    res.json(await findSound(guild_id, sound_id));
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "SoundboardSoundCreateSchema",
    responses: {
        201: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    if (!(await canManage(req)))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if ((await database_1.SoundboardSound.count({ where: { guild_id } })) >= MAX_SOUNDS)
        throw new HTTPError_1.HTTPError(`Maximum number of soundboard sounds reached (${MAX_SOUNDS})`, 400);
    const mime = body.sound?.match(/^data:([^;,]+)[;,]/)?.[1];
    if (!mime?.startsWith("audio/"))
        throw (0, util_1.FieldErrors)({
            sound: { code: "BINARY_TYPE_INVALID", message: "Sound must be an mp3 or ogg file" },
        });
    if (Buffer.byteLength(body.sound.split(",")[1] ?? "", "base64") > MAX_SOUND_BYTES)
        throw (0, util_1.FieldErrors)({
            sound: { code: "BINARY_TYPE_MAX_SIZE", message: "File cannot be larger than 512 KB" },
        });
    const id = util_1.Snowflake.generate();
    await (0, util_1.handleFile)(`/soundboard-sounds/${id}`, body.sound);
    await database_1.SoundboardSound.create({
        id,
        guild_id,
        name: body.name,
        volume: body.volume ?? 1,
        emoji_id: body.emoji_id ?? null,
        emoji_name: body.emoji_id ? null : (body.emoji_name ?? null),
        user_id: req.user_id,
        available: true,
    }).save();
    const sound = await findSound(guild_id, id);
    await (0, util_1.emitEvent)({ event: "GUILD_SOUNDBOARD_SOUND_CREATE", guild_id, data: sound.toJSON() });
    res.status(201).json(sound);
});
router.patch("/:sound_id", (0, middlewares_1.route)({
    requestBody: "SoundboardSoundModifySchema",
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sound_id } = req.params;
    const body = req.body;
    const sound = await findSound(guild_id, sound_id);
    if (!(await canManage(req, sound)))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (body.name !== undefined)
        sound.name = body.name;
    if (body.volume !== undefined)
        sound.volume = body.volume ?? 1;
    if (body.emoji_id !== undefined || body.emoji_name !== undefined) {
        sound.emoji_id = body.emoji_id ?? null;
        sound.emoji_name = body.emoji_id ? null : (body.emoji_name ?? null);
    }
    await sound.save();
    await (0, util_1.emitEvent)({ event: "GUILD_SOUNDBOARD_SOUND_UPDATE", guild_id, data: sound.toJSON() });
    res.json(sound);
});
router.delete("/:sound_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sound_id } = req.params;
    const sound = await findSound(guild_id, sound_id);
    if (!(await canManage(req, sound)))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    await database_1.SoundboardSound.delete({ id: sound_id, guild_id });
    await (0, util_1.deleteFile)(`/soundboard-sounds/${sound_id}`).catch(() => undefined);
    await (0, util_1.emitEvent)({
        event: "GUILD_SOUNDBOARD_SOUND_DELETE",
        guild_id,
        data: { guild_id, sound_id },
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=soundboard-sounds.js.map