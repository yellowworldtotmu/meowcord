"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const schemas_1 = require("@spacebar/schemas");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Interaction_1 = require("@spacebar/api/util/handlers/Interaction");
const activities_1 = require("@spacebar/api/activities");
const InteractionDelivery_1 = require("@spacebar/api/util/handlers/InteractionDelivery");
const util_2 = require("@spacebar/api/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const ComponentValidation_1 = require("@spacebar/api/util/handlers/ComponentValidation");
const FieldCaps_1 = require("@spacebar/api/util/handlers/FieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const body = req.body;
    const data = (body.data ?? {});
    const capErrors = (0, FieldCaps_1.interactionRequestErrors)(body);
    if (Object.keys(capErrors).length)
        throw (0, util_1.FieldErrors)(capErrors);
    if (typeof body.application_id !== "string")
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (typeof body.channel_id !== "string")
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    if (body.type === schemas_1.InteractionType.ApplicationCommand && typeof data.id === "string") {
        const entryPoint = await database_1.ApplicationCommand.findOne({
            where: {
                id: data.id,
                application_id: body.application_id,
                type: schemas_1.ApplicationCommandType.PRIMARY_ENTRY_POINT,
                handler: schemas_1.ApplicationCommandHandlerType.DISCORD_LAUNCH_ACTIVITY,
            },
        });
        if (entryPoint) {
            const ownSession = body.session_id && (await database_1.Session.exists({ where: { session_id: body.session_id, user_id: req.user_id } }));
            const interaction = {
                id: util_1.Snowflake.generate(),
                nonce: body.nonce,
                userId: req.user_id,
                sessionId: ownSession ? body.session_id : undefined,
            };
            const target = (0, Interaction_1.interactionTarget)(interaction);
            await (0, util_1.emitEvent)({
                event: "INTERACTION_CREATE",
                ...target,
                data: { id: interaction.id, nonce: body.nonce },
            });
            try {
                await (0, activities_1.launchActivity)({
                    userId: req.user_id,
                    applicationId: entryPoint.application_id,
                    channelId: body.channel_id,
                    sessionId: body.session_id,
                    nonce: body.nonce,
                });
            }
            catch (error) {
                const code = error.code;
                const reasons = {
                    10002: 3 /* InteractionFailureReason.ACTIVITY_LAUNCH_UNKNOWN_APPLICATION */,
                    10003: 4 /* InteractionFailureReason.ACTIVITY_LAUNCH_UNKNOWN_CHANNEL */,
                    50013: 13 /* InteractionFailureReason.ACTIVITY_LAUNCH_INVALID_USER_PERMISSIONS */,
                    50024: 8 /* InteractionFailureReason.ACTIVITY_LAUNCH_INVALID_CHANNEL_TYPE */,
                };
                await (0, Interaction_1.emitInteractionFailure)(interaction, (code && reasons[code]) || 17 /* InteractionFailureReason.ACTIVITY_LAUNCH_FAILED_TO_LAUNCH */);
                return res.sendStatus(204);
            }
            await (0, util_1.emitEvent)({
                event: "INTERACTION_SUCCESS",
                ...target,
                data: { id: interaction.id, nonce: body.nonce ?? "" },
            });
            return res.sendStatus(204);
        }
    }
    const application = await database_1.Application.findOne({
        where: { id: body.application_id },
        relations: { bot: true },
    });
    if (!application?.bot)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const channel = await database_1.Channel.findOne({
        where: { id: body.channel_id },
        relations: { recipients: true },
    });
    if (!channel)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const guildId = channel.guild_id ?? undefined;
    const permission = await (0, util_1.getPermission)(req.user_id, guildId, channel);
    permission.hasThrow("VIEW_CHANNEL");
    if (guildId && !(await database_1.Member.exists({ where: { guild_id: guildId, id: req.user_id } })))
        throw util_1.DiscordApiErrors.MISSING_ACCESS;
    if (guildId && body.type !== schemas_1.InteractionType.MessageComponent && body.type !== schemas_1.InteractionType.ModalSubmit)
        permission.hasThrow("USE_APPLICATION_COMMANDS");
    const guildInstalled = guildId ? await database_1.Member.exists({ where: { guild_id: guildId, id: application.id } }) : false;
    const userInstalled = await database_1.ApplicationAuthorization.exists({
        where: { user_id: req.user_id, application_id: application.id, integration_type: 1 },
    });
    const botDm = !guildId && channel.type === schemas_1.ChannelType.DM && !!channel.recipients?.some((r) => r.user_id === application.id);
    const context = guildId ? 0 : botDm ? 1 : 2;
    const authorizingOwners = {
        ...(guildInstalled && guildId && { "0": guildId }),
        ...(botDm && { "0": "0" }),
        ...(userInstalled && { "1": req.user_id }),
    };
    if (!Object.keys(authorizingOwners).length)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const forceEphemeral = !!guildId && !guildInstalled && !permission.has("USE_EXTERNAL_APPS");
    const interactionId = util_1.Snowflake.generate();
    const token = Buffer.from(`interaction:${interactionId}:${(0, node_crypto_1.randomBytes)(48).toString("hex")}`).toString("base64url");
    const triggering = body.type === schemas_1.InteractionType.ModalSubmit ? await (0, util_1.findInteraction)(data.id) : undefined;
    if (body.type === schemas_1.InteractionType.ModalSubmit &&
        (!triggering || triggering.userId !== req.user_id || triggering.applicationId !== application.id || triggering.channelId !== channel.id))
        throw util_1.DiscordApiErrors.UNKNOWN_INTERACTION;
    let botData;
    let command = null;
    const messageId = body.type === schemas_1.InteractionType.MessageComponent ? body.message_id : triggering?.messageId;
    const message = messageId ? await (0, Interaction_1.fetchInteractionMessage)(messageId) : null;
    const authoredByApp = !!message &&
        (message.application_id === application.id || (!message.webhook_id && message.author_id === application.bot.id) || message.webhook?.application_id === application.id);
    if (messageId)
        permission.hasThrow("READ_MESSAGE_HISTORY");
    if (messageId && (!message || !(0, Interaction_1.canReadInteractionMessage)(message, channel.id, req.user_id) || !authoredByApp))
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    switch (body.type) {
        case schemas_1.InteractionType.ApplicationCommand:
        case schemas_1.InteractionType.ApplicationCommandAutocomplete: {
            command = await database_1.ApplicationCommand.findOne({
                where: { id: data.id, application_id: application.id },
            });
            if (!command || (command.guild_id && command.guild_id !== guildId))
                throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION_COMMAND;
            const integrationTypes = command.integration_types?.length ? command.integration_types : [0];
            const contexts = command.contexts?.length ? command.contexts : command.dm_permission === false ? [0] : [0, 1, 2];
            const usable = contexts.includes(context) && ((integrationTypes.includes(0) && (guildInstalled || botDm)) || (integrationTypes.includes(1) && userInstalled));
            if (!usable)
                throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION_COMMAND;
            const access = guildId && guildInstalled && !permission.has("ADMINISTRATOR")
                ? await (0, ApplicationCommands_1.canUseCommand)(command, guildId, req.user_id, permission.cache.roles?.map((r) => r.id) ?? [], channel.id)
                : undefined;
            if (access && !access.allowed)
                throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("application command permissions");
            if (guildId && guildInstalled && !access?.explicit && command.default_member_permissions != null && !permission.has("ADMINISTRATOR")) {
                const required = BigInt(command.default_member_permissions);
                if (required === 0n || (permission.bitfield & required) !== required)
                    throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("default_member_permissions");
            }
            const targetId = data.target_id;
            const uploads = (data.attachments ?? []);
            const attachments = {};
            for (const upload of uploads) {
                const id = util_1.Snowflake.generate();
                const attachment = await (0, util_2.convertCloudAttachmentToAttachment)(upload, channel.id, id, req.user_id);
                attachment.id = id;
                attachments[upload.id] = { ...attachment.toJSON(), id };
            }
            const remap = (options) => options?.forEach((o) => {
                if (o.type === 11 && attachments[o.value])
                    o.value = attachments[o.value].id;
                remap(o.options);
            });
            remap(data.options);
            botData = {
                id: command.id,
                name: command.name,
                type: command.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT,
                guild_id: command.guild_id ?? undefined,
                options: data.options,
                target_id: targetId,
                resolved: await (0, Interaction_1.buildResolved)(data.options, guildId, channel.id, {
                    users: command.type === schemas_1.ApplicationCommandType.USER && targetId ? [targetId] : [],
                    messages: command.type === schemas_1.ApplicationCommandType.MESSAGE && targetId ? [targetId] : [],
                }, req.user_id).then((resolved) => Object.keys(attachments).length
                    ? {
                        ...resolved,
                        attachments: Object.fromEntries(Object.values(attachments).map((a) => [a.id, a])),
                    }
                    : resolved),
            };
            break;
        }
        case schemas_1.InteractionType.MessageComponent: {
            const values = data.values;
            const componentType = (data.component_type ?? data.type);
            const definition = (0, ComponentValidation_1.findMessageComponent)(message?.components, data.custom_id, componentType);
            if (!definition)
                throw (0, util_1.FieldErrors)({
                    data: {
                        code: "COMPONENT_NOT_FOUND",
                        message: "The component is missing, disabled or has a different type.",
                    },
                });
            if (componentType !== 2) {
                const submitted = values ?? [];
                if (new Set(submitted).size !== submitted.length || submitted.length < (definition.min_values ?? 1) || submitted.length > (definition.max_values ?? 1))
                    throw (0, util_1.FieldErrors)({
                        data: {
                            code: "COMPONENT_INVALID_VALUES",
                            message: "Select values do not match the component bounds.",
                        },
                    });
                if (componentType === 3 && submitted.some((value) => !definition.options?.some((option) => option.value === value)))
                    throw (0, util_1.FieldErrors)({
                        data: {
                            code: "COMPONENT_INVALID_VALUES",
                            message: "String select values must match the offered options.",
                        },
                    });
            }
            botData = {
                id: definition.id,
                custom_id: data.custom_id,
                component_type: componentType,
                values,
                resolved: values && componentType >= 5 && componentType <= 8
                    ? await (0, Interaction_1.buildResolved)(values.map((value) => ({
                        type: componentType === 5 ? 6 : componentType === 6 ? 8 : componentType === 8 ? 7 : 9,
                        value,
                    })), guildId, channel.id, {}, req.user_id)
                    : undefined,
            };
            break;
        }
        case schemas_1.InteractionType.ModalSubmit: {
            const uploads = (data.attachments ?? []);
            const attachments = await Promise.all(uploads.map(async (upload) => {
                const id = util_1.Snowflake.generate();
                const attachment = await (0, util_2.convertCloudAttachmentToAttachment)(upload, channel.id, id, req.user_id);
                attachment.id = id;
                return { ...attachment.toJSON(), id };
            }));
            const entityOptionTypes = { 5: 6, 6: 8, 7: 9, 8: 7 };
            const entities = [];
            const normalise = (submitted = [], defined = []) => submitted.map((component, index) => {
                const definition = defined[index]?.type === component.type ? defined[index] : undefined;
                const out = {
                    ...component,
                    ...(typeof definition?.id === "number" && { id: definition.id }),
                };
                if (component.components)
                    out.components = normalise(component.components, definition?.components);
                if (component.component)
                    [out.component] = normalise([component.component], definition?.component && [definition.component]);
                if ([3, 5, 6, 7, 8, 19, 22].includes(component.type))
                    out.values = component.values ?? [];
                if (component.type === 4)
                    out.value = component.value ?? "";
                if (component.type === 19)
                    out.values = out.values.map((index) => attachments[index]?.id).filter(Boolean);
                if (entityOptionTypes[component.type])
                    entities.push(...out.values.map((value) => ({
                        type: entityOptionTypes[component.type],
                        value,
                    })));
                return out;
            });
            const components = normalise(data.components, triggering?.modalComponents);
            const resolved = {
                ...(entities.length ? await (0, Interaction_1.buildResolved)(entities, guildId, channel.id, {}, req.user_id) : {}),
                ...(attachments.length ? { attachments: Object.fromEntries(attachments.map((a) => [a.id, a])) } : {}),
            };
            botData = {
                custom_id: data.custom_id,
                components,
                ...(Object.keys(resolved).length ? { resolved } : {}),
            };
            break;
        }
        default:
            throw new HTTPError_1.HTTPError("Invalid interaction type", 400);
    }
    const session = body.session_id ? await database_1.Session.findOne({ where: { session_id: body.session_id, user_id: req.user_id } }) : null;
    const interaction = await (0, util_1.storeInteraction)({
        id: interactionId,
        token,
        applicationId: application.id,
        userId: req.user_id,
        sessionId: session?.session_id,
        channelId: channel.id,
        guildId,
        nonce: body.nonce,
        messageId: messageId,
        type: body.type,
        commandType: command?.type ?? (command ? schemas_1.ApplicationCommandType.CHAT_INPUT : undefined),
        commandName: command
            ? [
                command.name,
                ...(function path(options) {
                    const sub = options?.find((o) => o.type === 1 || o.type === 2);
                    return sub ? [sub.name ?? "", ...path(sub.options)] : [];
                })(data.options),
            ].join(" ")
            : undefined,
        commandId: command?.id,
        commandOptions: data.options,
        targetId: data.target_id,
        customId: data.custom_id,
        componentType: data.component_type,
        authorizingOwners,
        forceEphemeral,
        triggeringInteraction: triggering
            ? (({ triggeringInteraction, ...rest }) => {
                void triggeringInteraction;
                return rest;
            })(triggering)
            : undefined,
    });
    if (body.type !== schemas_1.InteractionType.ApplicationCommandAutocomplete) {
        await (0, util_1.emitEvent)({
            event: "INTERACTION_CREATE",
            ...(session ? { session_id: session.session_id } : { user_id: req.user_id }),
            data: { id: interactionId, nonce: body.nonce },
        });
    }
    const guild = guildId ? await database_1.Guild.findOne({ where: { id: guildId } }) : null;
    const member = guildId
        ? await database_1.Member.findOne({
            where: { guild_id: guildId, id: req.user_id },
            relations: { user: true, roles: true },
        })
        : null;
    const appPermissions = await (0, util_1.getPermission)(application.id, guildId, channel).catch(() => null);
    const payload = {
        id: interactionId,
        application_id: application.id,
        type: body.type,
        data: botData,
        token,
        version: 1,
        channel_id: channel.id,
        channel: {
            id: channel.id,
            type: channel.type,
            name: channel.name ?? undefined,
            guild_id: guildId,
            parent_id: channel.parent_id ?? undefined,
            nsfw: channel.nsfw,
            flags: channel.flags,
            permissions: permission.bitfield.toString(),
            recipients: guildId ? undefined : channel.recipients?.map((r) => ({ id: r.user_id })),
        },
        app_permissions: (appPermissions?.bitfield ?? new util_1.Permissions(["SEND_MESSAGES", "EMBED_LINKS", "ATTACH_FILES", "USE_EXTERNAL_EMOJIS"]).bitfield).toString(),
        locale: req.user?.settings?.locale ?? "en-US",
        entitlements: [],
        entitlement_sku_ids: [],
        authorizing_integration_owners: authorizingOwners,
        context,
        attachment_size_limit: util_1.Config.get().cdn.maxAttachmentSize,
        ...(guild && {
            guild_id: guild.id,
            guild: { id: guild.id, features: guild.features, locale: guild.preferred_locale ?? "en-US" },
            guild_locale: guild.preferred_locale ?? "en-US",
        }),
        ...(member ? { member: { ...member.toPublicMember(), permissions: permission.bitfield.toString() } } : { user: req.user.toPublicUser() }),
        ...(message && { message: message.toJSON() }),
    };
    const deadline = Date.now() + InteractionDelivery_1.INTERACTION_RESPONSE_WINDOW_MS;
    if (application.interactions_endpoint_url)
        (0, util_1.trackBackground)((0, InteractionDelivery_1.deliverOverHttp)(application.id, application.interactions_endpoint_url, interaction, payload, deadline));
    else
        await (0, util_1.emitEvent)({
            event: "INTERACTION_CREATE",
            user_id: application.id,
            data: payload,
        });
    if (body.type !== schemas_1.InteractionType.ApplicationCommandAutocomplete)
        (0, util_1.trackBackground)(new Promise((resolve) => setTimeout(resolve, Math.max(0, deadline - Date.now())))
            .then(() => (0, util_1.findInteraction)(interaction.id))
            .then((current) => (current && !current.acknowledged && !current.failureSent ? (0, Interaction_1.emitInteractionFailure)(current) : undefined))
            .catch((error) => console.error("[Interactions] could not check the response window:", error.message)));
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map