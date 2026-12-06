"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const reactionEmoji_1 = require("@spacebar/api/util/utility/reactionEmoji");
const router = (0, express_1.Router)({ mergeParams: true });
const getType = (value, burst) => (Number(value) === 1 /* ReactionType.burst */ || burst === "true" ? 1 /* ReactionType.burst */ : 0 /* ReactionType.normal */);
const findReaction = (reactions, emoji) => reactions.find((x) => (emoji.id ? x.emoji.id === emoji.id : !x.emoji.id && x.emoji.name === emoji.name));
const usersOf = (reaction, type) => (type === 1 /* ReactionType.burst */ ? (reaction.burst_user_ids ??= []) : reaction.user_ids);
const recount = (reaction) => (reaction.count = reaction.user_ids.length + (reaction.burst_user_ids?.length ?? 0));
async function removeReaction(req, res, type) {
    let { user_id } = req.params;
    const { message_id, channel_id } = req.params;
    const emoji = (0, reactionEmoji_1.parseReactionEmoji)(req.params.emoji);
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
    if (user_id === "@me")
        user_id = req.user_id;
    else if (user_id !== req.user_id)
        (await (0, util_2.getPermission)(req.user_id, undefined, channel_id)).hasThrow("MANAGE_MESSAGES");
    const reaction = await database_1.Message.mutate({ id: message_id, channel_id }, (message) => {
        if (!message)
            throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
        const reaction = findReaction(message.reactions, emoji);
        const users = reaction && usersOf(reaction, type);
        if (!reaction || !users?.includes(user_id))
            throw new HTTPError_1.HTTPError("Reaction not found", 404);
        users.splice(users.indexOf(user_id), 1);
        if (!recount(reaction))
            message.reactions.splice(message.reactions.indexOf(reaction), 1);
        return reaction;
    });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_REACTION_REMOVE",
        channel_id,
        data: {
            user_id,
            channel_id,
            message_id,
            guild_id: channel.guild_id,
            emoji: reaction.emoji,
            burst: type === 1 /* ReactionType.burst */,
            type,
        },
    });
    res.sendStatus(204);
}
router.delete("/", (0, middlewares_1.route)({
    permission: "MANAGE_MESSAGES",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    await database_1.Message.update({ id: message_id, channel_id }, { reactions: [] });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_REACTION_REMOVE_ALL",
        channel_id,
        data: {
            channel_id,
            message_id,
            guild_id: channel.guild_id,
        },
    });
    res.sendStatus(204);
});
router.delete("/:emoji", (0, middlewares_1.route)({
    permission: "MANAGE_MESSAGES",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const emoji = (0, reactionEmoji_1.parseReactionEmoji)(req.params.emoji);
    const { reaction, guild_id } = await database_1.Message.mutate({ id: message_id, channel_id }, (message) => {
        if (!message)
            throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
        const reaction = findReaction(message.reactions, emoji);
        if (!reaction)
            throw new HTTPError_1.HTTPError("Reaction not found", 404);
        message.reactions.splice(message.reactions.indexOf(reaction), 1);
        return { reaction, guild_id: message.guild_id };
    });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_REACTION_REMOVE_EMOJI",
        channel_id,
        data: {
            channel_id,
            message_id,
            guild_id,
            emoji: reaction.emoji,
        },
    });
    res.sendStatus(204);
});
router.get("/:emoji", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    query: {
        limit: { type: "number" },
        after: { type: "string" },
        type: { type: "number" },
    },
    responses: {
        200: {
            body: "PublicUser",
        },
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const emoji = (0, reactionEmoji_1.parseReactionEmoji)(req.params.emoji);
    const type = getType(req.query.type, req.query.burst);
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
    });
    const reaction = findReaction(message.reactions, emoji);
    if (!reaction)
        return res.json([]);
    const after = req.query.after ? `${req.query.after}` : undefined;
    const ids = usersOf(reaction, type).filter((id) => !after || BigInt(id) > BigInt(after));
    if (!ids.length)
        return res.json([]);
    const users = await database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, order: { id: "ASC" }, take: limit });
    res.json(users.map((user) => user.toPublicUser()));
});
router.put("/:emoji/:user_id", (0, middlewares_1.route)({
    permission: "READ_MESSAGE_HISTORY",
    right: "SELF_ADD_REACTIONS",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), async (req, res) => {
    const { message_id, channel_id, user_id } = req.params;
    if (user_id !== "@me")
        throw new HTTPError_1.HTTPError("Invalid user");
    const emoji = (0, reactionEmoji_1.parseReactionEmoji)(req.params.emoji, true);
    const type = getType(req.query.type, req.query.burst);
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (channel.guild_id) {
        await (0, util_1.assertCanInteract)(channel.guild_id, req.user_id);
        await (0, util_1.assertGuildVerification)(channel.guild_id, req.user_id);
    }
    const external_emoji = emoji.id ? await database_1.Emoji.findOne({ where: { id: emoji.id } }) : undefined;
    if (emoji.id && !external_emoji)
        throw util_2.DiscordApiErrors.UNKNOWN_EMOJI;
    if (external_emoji) {
        emoji.animated = external_emoji.animated;
        emoji.name = external_emoji.name;
    }
    const added = await database_1.Message.mutate({ id: message_id, channel_id }, async (message) => {
        if (!message)
            throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
        let reaction = findReaction(message.reactions, emoji);
        if (!reaction) {
            req.permission?.hasThrow("ADD_REACTIONS");
            if (external_emoji && channel.guild_id != external_emoji.guild_id)
                req.permission?.hasThrow("USE_EXTERNAL_EMOJIS");
            reaction = { count: 0, emoji, user_ids: [], burst_user_ids: [], burst_colors: [] };
            message.reactions.push(reaction);
        }
        const users = usersOf(reaction, type);
        if (users.includes(req.user_id))
            return undefined;
        users.push(req.user_id);
        recount(reaction);
        if (type === 1 /* ReactionType.burst */ && !reaction.burst_colors?.length)
            reaction.burst_colors = await (0, util_1.getBurstColors)(reaction.emoji);
        return { reaction, author_id: message.author_id };
    });
    if (!added)
        return res.sendStatus(204);
    const { reaction } = added;
    const member = channel.guild_id
        ? (await database_1.Member.findOneOrFail({
            where: { id: req.user_id, guild_id: channel.guild_id },
            relations: { roles: true, user: true },
            select: {
                index: true,
                ...Object.fromEntries(schemas_1.PublicMemberProjection.map((x) => [x, true])),
                user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
                roles: {
                    id: true,
                },
            },
        })).toPublicMember()
        : undefined;
    await (0, util_2.emitEvent)({
        event: "MESSAGE_REACTION_ADD",
        channel_id,
        data: {
            user_id: req.user_id,
            channel_id,
            message_id,
            guild_id: channel.guild_id,
            emoji: reaction.emoji,
            member,
            burst: type === 1 /* ReactionType.burst */,
            burst_colors: type === 1 /* ReactionType.burst */ ? (reaction.burst_colors ?? []) : [],
            message_author_id: added.author_id,
            type,
        },
    });
    // staff voting on an appeal review the appeals account sent them
    (0, util_1.handleAppealVote)(message_id, req.user_id, reaction.emoji.name ?? "").catch((e) => console.error("[Safety] appeal vote failed", e));
    res.sendStatus(204);
});
router.delete("/:emoji/:user_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), (req, res) => removeReaction(req, res, getType(req.query.type, req.query.burst)));
router.delete("/:emoji/:type/:user_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), (req, res) => removeReaction(req, res, getType(req.params.type)));
exports.default = router;
//# sourceMappingURL=reactions.js.map