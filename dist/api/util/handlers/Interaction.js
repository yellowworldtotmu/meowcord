"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.interactionTarget = interactionTarget;
exports.emitInteractionSuccess = emitInteractionSuccess;
exports.emitInteractionFailure = emitInteractionFailure;
exports.fetchInteractionMessage = fetchInteractionMessage;
exports.canReadInteractionMessage = canReadInteractionMessage;
exports.buildResolved = buildResolved;
exports.createInteractionMessage = createInteractionMessage;
exports.editInteractionMessage = editInteractionMessage;
exports.deleteInteractionMessage = deleteInteractionMessage;
exports.messageBelongsToInteraction = messageBelongsToInteraction;
exports.processInteractionCallback = processInteractionCallback;
const polls_1 = require("../utility/polls");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const Message_1 = require("./Message");
const EmbedHandlers_1 = require("../utility/EmbedHandlers");
const activities_1 = require("@spacebar/api/activities");
const ComponentValidation_1 = require("./ComponentValidation");
const FieldCaps_1 = require("@spacebar/api/util/handlers/FieldCaps");
const SETTABLE_FLAGS = Number(util_1.MessageFlags.FLAGS.SUPPRESS_EMBEDS) |
    Number(util_1.MessageFlags.FLAGS.EPHEMERAL) |
    Number(util_1.MessageFlags.FLAGS.SUPPRESS_NOTIFICATIONS) |
    Number(util_1.MessageFlags.FLAGS.IS_VOICE_MESSAGE) |
    Number(util_1.MessageFlags.FLAGS.IS_COMPONENTS_V2);
const EPHEMERAL = Number(util_1.MessageFlags.FLAGS.EPHEMERAL);
const LOADING = Number(util_1.MessageFlags.FLAGS.LOADING);
const messageRelations = {
    author: true,
    webhook: true,
    application: true,
    mentions: true,
    mention_roles: true,
    mention_channels: true,
    sticker_items: true,
    attachments: true,
};
function resolveComponentMedia(components, attachments) {
    const visit = (node) => {
        if (!node || typeof node !== "object")
            return;
        if (Array.isArray(node))
            return node.forEach(visit);
        const record = node;
        for (const key of ["media", "file"]) {
            const media = record[key];
            if (!media?.url?.startsWith("attachment://"))
                continue;
            const attachment = attachments.find((a) => a.filename === media.url.slice("attachment://".length));
            if (!attachment)
                continue;
            const json = attachment.toJSON();
            Object.assign(media, {
                id: attachment.id,
                url: json.url,
                proxy_url: json.proxy_url,
                width: attachment.width ?? undefined,
                height: attachment.height ?? undefined,
                content_type: attachment.content_type ?? undefined,
                attachment_id: attachment.id,
            });
            if (key === "file")
                Object.assign(record, { name: attachment.filename, size: attachment.size });
        }
        Object.values(record).forEach(visit);
    };
    visit(components);
}
function interactionTarget(interaction) {
    return interaction.sessionId ? { session_id: interaction.sessionId } : { user_id: interaction.userId };
}
async function emitInteractionSuccess(interaction) {
    await (0, util_1.emitEvent)({
        event: "INTERACTION_SUCCESS",
        ...interactionTarget(interaction),
        data: { id: interaction.id, nonce: interaction.nonce ?? "" },
    });
}
async function emitInteractionFailure(interaction, reason = 2 /* InteractionFailureReason.TIMEOUT */) {
    await (0, util_1.emitEvent)({
        event: "INTERACTION_FAILURE",
        ...interactionTarget(interaction),
        data: { id: interaction.id, nonce: interaction.nonce, reason_code: reason },
    });
}
async function fetchInteractionMessage(id) {
    if (!id)
        return null;
    return database_1.Message.findOne({ where: { id }, relations: messageRelations });
}
function canReadInteractionMessage(message, channelId, userId) {
    return message.channel_id === channelId && (!(message.flags & EPHEMERAL) || message.interaction_metadata?.user_id === userId);
}
async function emitToAudience(message, event, userId) {
    const ephemeral = (message.flags & EPHEMERAL) !== 0;
    await (0, util_1.emitEvent)({
        event,
        ...(ephemeral ? { user_id: userId } : { channel_id: message.channel_id }),
        // toJSON leaves the nonce out. The client needs it on the response to replace its "used /command" placeholder,
        // otherwise the placeholder stays behind as a ghost message, the same way sent messages carry theirs.
        data: {
            ...message.toJSON(),
            nonce: event === "MESSAGE_CREATE" ? (message.nonce ?? undefined) : undefined,
        },
    });
}
async function buildResolved(options, guildId, channelId, extra = {}, requesterId) {
    const users = new Set(extra.users ?? []);
    const roles = new Set();
    const channels = new Set();
    const walk = (list) => {
        for (const option of list ?? []) {
            if (option.options)
                walk(option.options);
            const value = option.value;
            if (!value)
                continue;
            if (option.type === schemas_1.ApplicationCommandOptionType.USER)
                users.add(value);
            if (option.type === schemas_1.ApplicationCommandOptionType.ROLE)
                roles.add(value);
            if (option.type === schemas_1.ApplicationCommandOptionType.CHANNEL)
                channels.add(value);
            if (option.type === schemas_1.ApplicationCommandOptionType.MENTIONABLE) {
                users.add(value);
                roles.add(value);
            }
        }
    };
    walk(options);
    const resolved = {};
    if (users.size) {
        const eligibleIds = guildId
            ? (await database_1.Member.find({ where: { guild_id: guildId, id: (0, typeorm_1.In)([...users]) } })).map((member) => member.id)
            : ((await database_1.Channel.findOneOrFail({ where: { id: channelId }, relations: { recipients: true } })).recipients?.map((recipient) => recipient.user_id) ?? []);
        const found = await database_1.User.find({ where: { id: (0, typeorm_1.In)([...users].filter((id) => eligibleIds.includes(id))) } });
        if (extra.users?.some((id) => !found.some((user) => user.id === id)))
            throw util_1.DiscordApiErrors.UNKNOWN_USER;
        if (found.length)
            resolved.users = Object.fromEntries(found.map((u) => [u.id, u.toPublicUser()]));
        if (guildId && found.length) {
            const members = await database_1.Member.find({
                where: { guild_id: guildId, id: (0, typeorm_1.In)(found.map((u) => u.id)) },
                relations: { roles: true },
            });
            if (members.length) {
                const permissionChannel = await database_1.Channel.createQueryBuilder("interaction_permission_channel")
                    .setFindOptions({
                    where: { id: channelId },
                    relations: { recipients: true, thread_members: { member: true } },
                    select: {
                        type: true,
                        parent_id: true,
                        id: true,
                        recipients: true,
                        permission_overwrites: true,
                        owner_id: true,
                        guild_id: true,
                    },
                })
                    .getOneOrFail();
                const permissionGuild = await database_1.Guild.findOneOrFail({
                    where: { id: permissionChannel.guild_id || guildId },
                    select: { id: true, owner_id: true, verification_level: true },
                });
                const byId = new Map(found.map((user) => [user.id, user]));
                resolved.members = Object.fromEntries(await Promise.all(members.map(async (m) => {
                    const { user, ...rest } = m.toPublicMember();
                    void user;
                    return [
                        m.id,
                        {
                            ...rest,
                            roles: rest.roles?.filter((id) => id !== guildId),
                            permissions: (await (0, util_1.getPermission)(m.id, permissionGuild, permissionChannel, {
                                user: byId.get(m.id),
                                member: m,
                            })).bitfield.toString(),
                        },
                    ];
                })));
            }
        }
    }
    if (roles.size && guildId) {
        const found = await database_1.Role.find({ where: { guild_id: guildId, id: (0, typeorm_1.In)([...roles]) } });
        if (found.length)
            resolved.roles = Object.fromEntries(found.map((r) => [r.id, r]));
    }
    if (channels.size) {
        const candidates = await database_1.Channel.find({ where: { id: (0, typeorm_1.In)([...channels]), ...(guildId ? { guild_id: guildId } : { id: channelId }) }, relations: { recipients: true } });
        const found = [];
        for (const candidate of candidates) {
            if (!channels.has(candidate.id))
                continue;
            if (!requesterId || !(await (0, util_1.getPermission)(requesterId, guildId, candidate)).has("VIEW_CHANNEL"))
                continue;
            found.push(candidate);
        }
        if (found.length)
            resolved.channels = Object.fromEntries(found.map((c) => [
                c.id,
                {
                    id: c.id,
                    name: c.name,
                    type: c.type,
                    parent_id: c.parent_id,
                    guild_id: c.guild_id,
                    nsfw: c.nsfw,
                    position: c.position,
                    flags: c.flags,
                },
            ]));
    }
    if (extra.messages?.length) {
        if (!requesterId)
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        const permission = await (0, util_1.getPermission)(requesterId, guildId, channelId);
        permission.hasThrow("VIEW_CHANNEL");
        permission.hasThrow("READ_MESSAGE_HISTORY");
        const found = await database_1.Message.find({
            where: { id: (0, typeorm_1.In)(extra.messages), channel_id: channelId },
            relations: messageRelations,
        });
        if (found.length !== new Set(extra.messages).size || found.some((message) => !canReadInteractionMessage(message, channelId, requesterId)))
            throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
        if (found.length)
            resolved.messages = Object.fromEntries(found.map((m) => [m.id, m.toJSON()]));
    }
    return Object.keys(resolved).length ? resolved : undefined;
}
async function interactionMetadata(interaction, extra = {}) {
    const user = await database_1.User.findOneOrFail({ where: { id: interaction.userId } });
    const targetUserId = [interaction, interaction.triggeringInteraction].find((i) => i?.commandType === schemas_1.ApplicationCommandType.USER)?.targetId;
    const targetUser = targetUserId ? (await database_1.User.findOne({ where: { id: targetUserId } }))?.toPublicUser() : undefined;
    const base = (i) => ({
        id: i.id,
        type: i.type,
        user: user.toPublicUser(),
        user_id: i.userId,
        authorizing_integration_owners: i.authorizingOwners,
        ...(i.type === schemas_1.InteractionType.ApplicationCommand && {
            name: i.commandName,
            command_type: i.commandType,
            ...(i.commandType === schemas_1.ApplicationCommandType.USER && i.targetId && { target_user: targetUser }),
            ...(i.commandType === schemas_1.ApplicationCommandType.MESSAGE && i.targetId && { target_message_id: i.targetId }),
        }),
        ...(i.type === schemas_1.InteractionType.MessageComponent && { interacted_message_id: i.messageId }),
    });
    return {
        ...base(interaction),
        ...(interaction.triggeringInteraction && {
            triggering_interaction_metadata: base(interaction.triggeringInteraction),
        }),
        ...extra,
    };
}
function messageTypeFor(interaction) {
    const origin = interaction.type === schemas_1.InteractionType.ModalSubmit && interaction.triggeringInteraction ? interaction.triggeringInteraction : interaction;
    if (origin.type === schemas_1.InteractionType.ApplicationCommand) {
        if (origin.commandType === schemas_1.ApplicationCommandType.USER || origin.commandType === schemas_1.ApplicationCommandType.MESSAGE)
            return { type: schemas_1.MessageType.CONTEXT_MENU_COMMAND, origin };
        return { type: schemas_1.MessageType.APPLICATION_COMMAND, origin };
    }
    return { type: schemas_1.MessageType.REPLY, origin };
}
async function createInteractionMessage(interaction, data = {}, opts = {}) {
    let flags = (data.flags ?? 0) & SETTABLE_FLAGS;
    if (interaction.forceEphemeral)
        flags |= EPHEMERAL;
    if (opts.loading)
        flags |= LOADING;
    const ephemeral = (flags & EPHEMERAL) !== 0;
    if (!opts.loading && !data.content && !data.embeds?.length && !data.components?.length && !data.attachments?.length && !data.poll)
        throw new HTTPError_1.HTTPError("Cannot send an empty message", 400);
    if (data.content && data.content.length > util_1.Config.get().limits.message.maxCharacters)
        throw new HTTPError_1.HTTPError("Content length over max character limit", 400);
    const { type, origin } = messageTypeFor(interaction);
    const referenceId = type === schemas_1.MessageType.REPLY ? origin.messageId : origin.commandType === schemas_1.ApplicationCommandType.MESSAGE ? origin.targetId : undefined;
    const referenced = referenceId ? await database_1.Message.findOne({ where: { id: referenceId, channel_id: interaction.channelId } }) : null;
    const user = await database_1.User.findOneOrFail({ where: { id: interaction.userId } });
    const message = await (0, Message_1.handleMessage)({
        type,
        timestamp: new Date(),
        application_id: interaction.applicationId,
        channel_id: interaction.channelId,
        author_id: interaction.applicationId,
        nonce: opts.followup ? undefined : interaction.nonce,
        content: data.content ?? "",
        components: data.components ?? [],
        tts: data.tts,
        embeds: data.embeds ?? [],
        attachments: data.attachments,
        poll: data.poll,
        flags,
        reactions: [],
        allowed_mentions: data.allowed_mentions,
        message_reference: referenced
            ? {
                message_id: referenced.id,
                channel_id: referenced.channel_id,
                guild_id: referenced.guild_id ?? undefined,
            }
            : undefined,
        interaction: origin.type === schemas_1.InteractionType.ApplicationCommand
            ? {
                id: origin.id,
                type: origin.type,
                name: origin.commandName ?? "",
                user: user.toPublicUser(),
                command_id: origin.commandId,
                options: origin.commandOptions,
            }
            : undefined,
        interaction_metadata: (await interactionMetadata(interaction, opts.followup && interaction.responseMessageId ? { original_response_message_id: interaction.responseMessageId } : {})),
    });
    message.type = type;
    resolveComponentMedia(message.components, message.attachments ?? []);
    if (referenced?.author_id && !message.content?.match(new RegExp(`<@!?${referenced.author_id}>`)))
        message.mentions = message.mentions.filter((u) => u.id !== referenced.author_id);
    if (!referenced) {
        message.message_reference = undefined;
        message.referenced_message = undefined;
    }
    await message.save();
    (0, polls_1.scheduleSavedPoll)(message);
    if (message.attachments?.length)
        await Promise.all(message.attachments.map((a) => a.save()));
    await emitToAudience(message, "MESSAGE_CREATE", interaction.userId);
    if (!ephemeral)
        (0, Message_1.postHandleMessage)(message).catch((e) => console.error("[Interaction] post-message handler failed", e));
    return message;
}
async function editInteractionMessage(interaction, message, data) {
    if (data.content && data.content.length > util_1.Config.get().limits.message.maxCharacters)
        throw new HTTPError_1.HTTPError("Content length over max character limit", 400);
    const componentErrors = (0, ComponentValidation_1.componentMessageErrors)({ ...message, ...data }, message.flags);
    if (Object.keys(componentErrors).length)
        throw (0, util_1.FieldErrors)(componentErrors);
    if (data.components)
        (0, Message_1.handleComps)(data.components, data.flags ?? message.flags);
    const wasLoading = (message.flags & LOADING) !== 0;
    if (data.content !== undefined)
        message.content = data.content ?? "";
    if (data.embeds !== undefined)
        message.embeds = (data.embeds ?? []).map((embed) => ({
            ...embed,
            type: embed.type || schemas_1.EmbedType.rich,
        }));
    if (data.components !== undefined) {
        const flags = data.flags ?? message.flags;
        if (data.components)
            (0, Message_1.handleComps)(data.components, flags);
        message.components = data.components ?? [];
        resolveComponentMedia(message.components, message.attachments ?? []);
    }
    if (data.poll !== undefined)
        message.poll = data.poll;
    if (data.flags !== undefined)
        message.flags = (message.flags & (EPHEMERAL | LOADING | ComponentValidation_1.COMPONENTS_V2)) | (data.flags & SETTABLE_FLAGS & ~EPHEMERAL);
    if (data.attachments !== undefined && data.attachments.length === 0)
        message.attachments = [];
    message.flags &= ~LOADING;
    if (!wasLoading)
        message.edited_timestamp = new Date();
    await message.save();
    await emitToAudience(message, "MESSAGE_UPDATE", interaction.userId);
    if (data.components && !(message.flags & EPHEMERAL))
        (0, EmbedHandlers_1.fillComponentMedia)(message).catch((e) => console.error("[Interaction] component media unfurl failed", e));
    return message;
}
async function deleteInteractionMessage(interaction, message) {
    await database_1.Message.delete({ id: message.id });
    const ephemeral = (message.flags & EPHEMERAL) !== 0;
    await (0, util_1.emitEvent)({
        event: "MESSAGE_DELETE",
        ...(ephemeral ? { user_id: interaction.userId } : { channel_id: message.channel_id }),
        data: {
            id: message.id,
            channel_id: message.channel_id,
            guild_id: message.guild_id ?? undefined,
        },
    });
}
function messageBelongsToInteraction(interaction, message) {
    if (!message)
        return false;
    const metadata = message.interaction_metadata;
    return message.channel_id === interaction.channelId && message.application_id === interaction.applicationId && metadata?.id === interaction.id;
}
async function processInteractionCallback(interaction, body, files = []) {
    const allowed = {
        [schemas_1.InteractionCallbackType.CHANNEL_MESSAGE_WITH_SOURCE]: [schemas_1.InteractionType.ApplicationCommand, schemas_1.InteractionType.MessageComponent, schemas_1.InteractionType.ModalSubmit],
        [schemas_1.InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE]: [schemas_1.InteractionType.ApplicationCommand, schemas_1.InteractionType.MessageComponent, schemas_1.InteractionType.ModalSubmit],
        [schemas_1.InteractionCallbackType.DEFERRED_UPDATE_MESSAGE]: [schemas_1.InteractionType.MessageComponent, schemas_1.InteractionType.ModalSubmit],
        [schemas_1.InteractionCallbackType.UPDATE_MESSAGE]: [schemas_1.InteractionType.MessageComponent, schemas_1.InteractionType.ModalSubmit],
        [schemas_1.InteractionCallbackType.APPLICATION_COMMAND_AUTOCOMPLETE_RESULT]: [schemas_1.InteractionType.ApplicationCommandAutocomplete],
        [schemas_1.InteractionCallbackType.MODAL]: [schemas_1.InteractionType.ApplicationCommand, schemas_1.InteractionType.MessageComponent],
        [schemas_1.InteractionCallbackType.LAUNCH_ACTIVITY]: [schemas_1.InteractionType.ApplicationCommand, schemas_1.InteractionType.MessageComponent, schemas_1.InteractionType.ModalSubmit],
    };
    if (!allowed[body.type]?.includes(interaction.type))
        throw new util_1.ApiError("Interaction callback type is not valid for this interaction", 50035, 400);
    if ((body.type === schemas_1.InteractionCallbackType.UPDATE_MESSAGE || body.type === schemas_1.InteractionCallbackType.DEFERRED_UPDATE_MESSAGE) && !interaction.messageId)
        throw new util_1.ApiError("This interaction is not attached to a message", 50035, 400);
    if (body.type === schemas_1.InteractionCallbackType.MODAL) {
        const modalErrors = (0, FieldCaps_1.modalComponentErrors)(body.data?.components);
        if (Object.keys(modalErrors).length)
            throw (0, util_1.FieldErrors)(modalErrors);
    }
    if (!(await (0, util_1.acknowledgeInteraction)(interaction)))
        throw new util_1.ApiError("Interaction has already been acknowledged.", 40060, 400);
    if (files.length && "data" in body && body.data && typeof body.data === "object") {
        const folder = util_1.Snowflake.generate();
        const deadline = (0, util_1.uploadDeadline)();
        const uploaded = await Promise.all(files.map((file) => (0, util_1.uploadFile)(`/attachments/${interaction.channelId}/${folder}`, file, `application:${interaction.applicationId}`, deadline).then((f) => database_1.Attachment.create(f))));
        body.data.attachments = uploaded;
    }
    let message = null;
    try {
        switch (body.type) {
            case schemas_1.InteractionCallbackType.CHANNEL_MESSAGE_WITH_SOURCE:
                message = await createInteractionMessage(interaction, body.data);
                interaction.responseMessageId = message.id;
                interaction.responseEphemeral = (message.flags & Number(util_1.MessageFlags.FLAGS.EPHEMERAL)) !== 0;
                break;
            case schemas_1.InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE:
                message = await createInteractionMessage(interaction, { flags: body.data?.flags }, { loading: true });
                interaction.responseMessageId = message.id;
                interaction.responseEphemeral = (message.flags & Number(util_1.MessageFlags.FLAGS.EPHEMERAL)) !== 0;
                interaction.responseLoading = true;
                break;
            case schemas_1.InteractionCallbackType.DEFERRED_UPDATE_MESSAGE:
                interaction.responseMessageId = interaction.messageId;
                break;
            case schemas_1.InteractionCallbackType.UPDATE_MESSAGE: {
                const target = await fetchInteractionMessage(interaction.messageId);
                if (!target)
                    throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
                message = await editInteractionMessage(interaction, target, body.data);
                interaction.responseMessageId = message.id;
                break;
            }
            case schemas_1.InteractionCallbackType.APPLICATION_COMMAND_AUTOCOMPLETE_RESULT:
                await (0, util_1.emitEvent)({
                    event: "APPLICATION_COMMAND_AUTOCOMPLETE_RESPONSE",
                    ...interactionTarget(interaction),
                    data: { nonce: interaction.nonce, choices: body.data.choices.slice(0, 25) },
                });
                break;
            case schemas_1.InteractionCallbackType.MODAL: {
                const application = await database_1.Application.findOneOrFail({
                    where: { id: interaction.applicationId },
                    relations: { bot: true },
                });
                const requireSelects = (nodes = []) => nodes.forEach((node) => {
                    if (node?.type !== undefined && [3, 5, 6, 7, 8, 19].includes(node.type))
                        node.required ??= true;
                    requireSelects([...(node?.components ?? []), ...(node?.component ? [node.component] : [])]);
                });
                requireSelects(body.data.components);
                (0, Message_1.assignComponentIds)(body.data.components);
                interaction.modalComponents = body.data.components;
                await (0, util_1.emitEvent)({
                    event: "INTERACTION_MODAL_CREATE",
                    ...interactionTarget(interaction),
                    data: {
                        id: interaction.id,
                        nonce: interaction.nonce,
                        channel_id: interaction.channelId,
                        custom_id: body.data.custom_id,
                        title: body.data.title,
                        components: body.data.components,
                        application: {
                            id: application.id,
                            name: application.name,
                            icon: application.icon ?? null,
                            description: application.description ?? "",
                            flags: application.flags,
                            bot: application.bot?.toPublicUser(),
                        },
                    },
                });
                break;
            }
            case schemas_1.InteractionCallbackType.LAUNCH_ACTIVITY:
                await (0, activities_1.launchActivity)({
                    userId: interaction.userId,
                    applicationId: interaction.applicationId,
                    channelId: interaction.channelId,
                    sessionId: interaction.sessionId,
                    nonce: interaction.nonce,
                });
                break;
            default:
                break;
        }
    }
    catch (error) {
        interaction.failureSent = true;
        await (0, util_1.releaseInteraction)(interaction);
        await emitInteractionFailure(interaction, 1 /* InteractionFailureReason.UNKNOWN */);
        throw error;
    }
    await (0, util_1.saveInteraction)(interaction);
    if (body.type !== schemas_1.InteractionCallbackType.APPLICATION_COMMAND_AUTOCOMPLETE_RESULT)
        await emitInteractionSuccess(interaction);
    return {
        interaction: {
            id: interaction.id,
            type: interaction.type,
            response_message_id: interaction.responseMessageId,
            response_message_loading: interaction.responseLoading ?? false,
            response_message_ephemeral: interaction.responseEphemeral ?? false,
        },
        resource: {
            type: body.type,
            message: message?.toJSON(),
        },
    };
}
//# sourceMappingURL=Interaction.js.map