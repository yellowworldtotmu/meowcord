"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assignComponentIds = assignComponentIds;
exports.handleComps = handleComps;
exports.resolveMessageComponentAttachments = resolveMessageComponentAttachments;
exports.handleMessage = handleMessage;
exports.postHandleMessage = postHandleMessage;
exports.syncCrosspostCopies = syncCrosspostCopies;
exports.sendMessage = sendMessage;
exports.processMessageOptionAttachments = processMessageOptionAttachments;
exports.isCloudAttachment = isCloudAttachment;
exports.isInternalCdnAttachment = isInternalCdnAttachment;
exports.convertCloudAttachmentToAttachment = convertCloudAttachmentToAttachment;
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
// noinspection ES6PreferShortImport -- Causes a circular reference...
const EmbedHandlers_1 = require("../utility/EmbedHandlers");
const Soundboard_1 = require("../utility/Soundboard");
const instanceAutomod_1 = require("../utility/instanceAutomod");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const polls_1 = require("../utility/polls");
const Slowmode_1 = require("./Slowmode");
const remoteMedia_1 = require("../utility/remoteMedia");
const e2ee_1 = require("../utility/e2ee");
const notifications_1 = require("../utility/notifications");
const ComponentValidation_1 = require("./ComponentValidation");
const FieldCaps_1 = require("@spacebar/api/util/handlers/FieldCaps");
const allow_empty = false;
// TODO: check webhook, application, system author, stickers
// TODO: embed gifs/videos/images
function checkActionRow(row, knownComponentIds, errors, rowIndex) {
    if (!row.components) {
        return;
    }
    if (row.components.length < 1 || row.components.length > 5) {
        errors[`data.components[${rowIndex}].components`] = {
            code: "BASE_TYPE_BAD_LENGTH",
            message: `Must be between 1 and 5 in length.`,
        };
    }
    for (const component of row.components) {
        if (component.type == schemas_1.MessageComponentType.Button && component.style != schemas_1.ButtonStyle.Link) {
            if (component.custom_id?.trim() === "") {
                errors[`data.components[${rowIndex}].components[${row.components.indexOf(component)}].custom_id`] = {
                    code: "BUTTON_COMPONENT_CUSTOM_ID_REQUIRED",
                    message: "A custom id required",
                };
            }
            if (knownComponentIds.includes(component.custom_id)) {
                errors[`data.components[${rowIndex}].components[${row.components.indexOf(component)}].custom_id`] = {
                    code: "COMPONENT_CUSTOM_ID_DUPLICATED",
                    message: "Component custom id cannot be duplicated",
                };
            }
            else {
                knownComponentIds.push(component.custom_id);
            }
        }
    }
}
async function processMedia(media, messageId, batchId, user, channel, id) {
    if (Object.keys(media).length > 1)
        throw new HTTPError_1.HTTPError("Extra keys for media items are not allowed");
    if (!URL.canParse(media.url))
        throw new HTTPError_1.HTTPError("media URL must be a URI");
    const url = new URL(media.url);
    if (!["http:", "https:", "attachment:"].includes(url.protocol))
        throw new HTTPError_1.HTTPError("invalid media protocol");
    let attEnt;
    let delWhenDone = false;
    const cleanup = async () => {
        if (!delWhenDone)
            return;
        const deletion = await fetch(`${util_1.Config.get().cdn.endpointPrivate?.replace(/\/+$/, "")}/attachments/${attEnt.uploadFilename}`, {
            headers: { signature: util_1.Config.get().security.requestSignature || "" },
            method: "DELETE",
            signal: AbortSignal.timeout(15000),
        });
        await deletion.body?.cancel();
    };
    try {
        if (url.protocol === "attachment:") {
            const filename = decodeURIComponent(`${url.hostname}${url.pathname}`);
            const owner = { userId: user.id, channelId: channel.id };
            attEnt = await database_1.CloudAttachment.findOneOrFail({
                where: [
                    { ...owner, uploadFilename: filename },
                    { ...owner, userFilename: filename },
                ],
            });
        }
        else {
            const limits = util_1.Config.get();
            const ceiling = Math.min(limits.cdn.maxAttachmentSize, limits.limits.message.maxAttachmentSize, limits.limits.message.maxEmbedDownloadSize > 0 ? limits.limits.message.maxEmbedDownloadSize : 5 * 1024 * 1024);
            let blob;
            try {
                blob = await (0, remoteMedia_1.downloadRemoteMedia)(url, ceiling);
            }
            catch {
                throw new HTTPError_1.HTTPError("Remote media must be public, respond promptly and fit the attachment download limit", 400);
            }
            const segment = url.pathname.split("/").findLast((part) => part) || id;
            const safeName = segment.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 255);
            const name = /^\.*$/.test(safeName) ? id : safeName;
            const uploadFilename = `${channel.id}/${batchId}/${id ?? "0"}/${name}`;
            attEnt = database_1.CloudAttachment.create({
                user: user,
                channel: channel,
                uploadFilename: uploadFilename,
                userAttachmentId: id ?? "0",
                userFilename: name,
                userFileSize: blob.size,
                userIsClip: false,
            });
            await attEnt.save();
            delWhenDone = true;
            const cdnUrl = util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
            const fetchUrl = `${cdnUrl}/attachments/${attEnt.uploadFilename}`;
            const upload = await fetch(fetchUrl, {
                method: "PUT",
                body: blob,
                signal: AbortSignal.timeout(15000),
            });
            await upload.body?.cancel();
            if (!upload.ok)
                throw new HTTPError_1.HTTPError("Failed to upload remote media", 500);
            // re-fetch due to changed DB entry
            attEnt = await database_1.CloudAttachment.findOneOrFail({
                where: {
                    id: attEnt.id,
                },
            });
        }
        const realAtt = database_1.Attachment.create({
            filename: attEnt.userFilename,
            size: attEnt.size,
            height: attEnt.height,
            width: attEnt.width,
            content_type: attEnt.contentType || attEnt.userOriginalContentType,
            channel_id: channel.id,
            message_id: messageId,
        });
        const cloneResponse = await fetch(`${util_1.Config.get().cdn.endpointPrivate?.replace(/\/+$/, "")}/attachments/${attEnt.uploadFilename}/clone_to_message/${messageId}?channel_id=${channel.id}&attachment_id=${realAtt.id}`, {
            method: "POST",
            signal: AbortSignal.timeout(15000),
            headers: {
                signature: util_1.Config.get().security.requestSignature || "",
            },
        });
        if (!cloneResponse.ok) {
            console.error(`[Message] Failed to clone attachment ${attEnt.userFilename} to message ${messageId}`);
            throw new HTTPError_1.HTTPError("Failed to process attachment: " + (await cloneResponse.text()), 500);
        }
        const cloneRespBody = (await cloneResponse.json());
        media.proxy_url = `${util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "")}/${cloneRespBody.new_path}`;
        if (url.protocol === "attachment:")
            media.url = media.proxy_url;
        await realAtt.save();
        //TODO maybe this needs to be a new DB object? I don't see a reason to do this rn though, though this id *should* technically be different from the id of the attachment
        media.id = realAtt.id;
        media.height = attEnt.height;
        media.width = attEnt.width;
        media.content_type = attEnt.contentType;
        //TODO flags?
        media.attachment_id = attEnt.id;
        //TODO preview stuff
        if (delWhenDone)
            return cleanup;
    }
    catch (error) {
        await cleanup().catch(() => { });
        throw error;
    }
}
function assignComponentIds(components) {
    const walk = (nodes, visit) => {
        for (const node of nodes) {
            if (!node || typeof node !== "object")
                continue;
            visit(node);
            walk([...(Array.isArray(node.components) ? node.components : []), ...(node.accessory ? [node.accessory] : []), ...(node.component ? [node.component] : [])], visit);
        }
    };
    const used = new Set();
    walk(components, (node) => {
        if (typeof node.id === "number" && node.id !== 0)
            used.add(node.id);
    });
    let next = 0;
    walk(components, (node) => {
        if (typeof node.id === "number" && node.id !== 0)
            return;
        do
            next++;
        while (used.has(next));
        node.id = next;
    });
    return components;
}
function handleComps(components, flags) {
    const validationErrors = (0, ComponentValidation_1.messageComponentErrors)(components, flags);
    if (Object.keys(validationErrors).length)
        throw (0, util_1.FieldErrors)(validationErrors);
    const conf = util_1.Config.get();
    const mediaGalleryLimit = conf.components.mediaGalleryLimit ?? 10;
    const actionRowLimit = conf.components.actionRowLimit ?? 5;
    const errors = {};
    const knownComponentIds = [];
    const compv2 = (flags || 0) & Number(util_1.MessageFlags.FLAGS.IS_COMPONENTS_V2);
    if (!compv2) {
        const bad = components.reduce((bad, comp) => bad || !schemas_1.v1CompTypes.has(comp.type), false);
        if (bad)
            throw new HTTPError_1.HTTPError("Must be comp v2");
        if (components.length > actionRowLimit)
            throw (0, util_1.FieldErrors)({
                components: {
                    code: "BASE_TYPE_MAX_LENGTH",
                    message: `Must be ${actionRowLimit} or fewer in length.`,
                },
            });
    }
    const count = (nodes) => nodes.reduce((sum, node) => sum + 1 + (Array.isArray(node.components) ? count(node.components) : 0) + (node.accessory ? 1 : 0), 0);
    if (count(components) > 40)
        throw (0, util_1.FieldErrors)({
            components: {
                code: "BASE_TYPE_MAX_LENGTH",
                message: "Must be 40 or fewer in total components.",
            },
        });
    const medias = [];
    for (const comp of components || []) {
        if (comp.type === schemas_1.MessageComponentType.ActionRow) {
            checkActionRow(comp, knownComponentIds, errors, components.indexOf(comp));
        }
        else if (comp.type === schemas_1.MessageComponentType.Section) {
            const accessory = comp.accessory;
            if (comp.components.length < 1 || comp.components.length > actionRowLimit) {
                errors[`data.components[${components.indexOf(comp)}].components`] = {
                    code: "TOO_LONG",
                    message: "Component list is too long",
                };
            }
            if (accessory.type === schemas_1.MessageComponentType.Thumbnail) {
                medias.push(accessory.media);
            }
        }
        else if (comp.type === schemas_1.MessageComponentType.TextDisplay) {
            //Here to make sure everything is checked
        }
        else if (comp.type === schemas_1.MessageComponentType.MediaGallery) {
            if (comp.items.length < 1 || comp.items.length > mediaGalleryLimit) {
                errors[`data.components[${components.indexOf(comp)}].items`] = {
                    code: "TOO_LONG",
                    message: "Media list is too long",
                };
            }
            medias.push(...comp.items.map(({ media }) => media));
        }
        else if (comp.type === schemas_1.MessageComponentType.File) {
            medias.push(comp.file);
        }
        else if (comp.type === schemas_1.MessageComponentType.Separator) {
            //Here to make sure everything is checked
        }
        else if (comp.type === schemas_1.MessageComponentType.Container) {
            for (const elm of comp.components) {
                switch (elm.type) {
                    case schemas_1.MessageComponentType.Separator:
                    case schemas_1.MessageComponentType.TextDisplay:
                        break;
                    case schemas_1.MessageComponentType.Section: {
                        const accessory = elm.accessory;
                        if (elm.components.length < 1 || elm.components.length > actionRowLimit) {
                            errors[`data.components[${components.indexOf(comp)}].components[${comp.components.indexOf(elm)}].components`] = {
                                code: "TOO_LONG",
                                message: "Component list is too long",
                            };
                        }
                        if (accessory.type === schemas_1.MessageComponentType.Thumbnail) {
                            medias.push(accessory.media);
                        }
                        break;
                    }
                    case schemas_1.MessageComponentType.MediaGallery:
                        if (elm.items.length < 1 || elm.items.length > mediaGalleryLimit) {
                            errors[`data.components[${components.indexOf(comp)}].components[${comp.components.indexOf(elm)}].items`] = {
                                code: "TOO_LONG",
                                message: "Media list is too long",
                            };
                        }
                        medias.push(...elm.items.map(({ media }) => media));
                        break;
                    case schemas_1.MessageComponentType.File: {
                        medias.push(elm.file);
                        break;
                    }
                    case schemas_1.MessageComponentType.ActionRow:
                        checkActionRow(elm, knownComponentIds, errors, components.indexOf(elm));
                        break;
                    default:
                        elm;
                }
            }
        }
        else {
            comp;
        }
    }
    if (medias.length > util_1.Config.get().limits.message.maxAttachments)
        errors.components = {
            code: "BASE_TYPE_MAX_LENGTH",
            message: `Must use ${util_1.Config.get().limits.message.maxAttachments} or fewer media attachments.`,
        };
    if (Object.keys(errors).length > 0) {
        throw (0, util_1.FieldErrors)(errors);
    }
    assignComponentIds(components);
    return async (messageId, user, channel) => {
        const batchId = `CLOUD_compUploads_${extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 128)}`;
        const cleanups = [];
        const pending = medias.entries();
        let stopped = false;
        const results = await Promise.allSettled(Array.from({ length: Math.min(4, medias.length) }, async () => {
            for (const [index, media] of pending) {
                if (stopped)
                    return;
                try {
                    const cleanup = await processMedia(media, messageId, batchId, user, channel, String(index));
                    if (cleanup)
                        cleanups.push(cleanup);
                }
                catch (error) {
                    stopped = true;
                    throw error;
                }
            }
        }));
        await Promise.allSettled(cleanups.map((cleanup) => cleanup()));
        const failed = results.find((result) => result.status === "rejected");
        if (failed?.status === "rejected")
            throw failed.reason;
    };
}
function resolveMessageComponentAttachments(components, attachments) {
    const visit = (node) => {
        if (!node || typeof node !== "object")
            return;
        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }
        const record = node;
        for (const key of ["media", "file"]) {
            const media = record[key];
            if (!media?.url?.startsWith("attachment://"))
                continue;
            const filename = decodeURIComponent(media.url.slice("attachment://".length));
            const attachment = attachments.find((item) => item.filename === filename);
            if (!attachment)
                throw (0, util_1.FieldErrors)({
                    components: {
                        code: "COMPONENT_ATTACHMENT_NOT_FOUND",
                        message: "Component media must reference an attachment on this message.",
                    },
                });
            const json = database_1.Attachment.prototype.toJSON.call(attachment);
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
        for (const key of ["components", "accessory", "items"])
            visit(record[key]);
    };
    visit(components);
}
function checkMessageLimits(opts) {
    const componentErrors = (0, ComponentValidation_1.componentMessageErrors)(opts);
    if (Object.keys(componentErrors).length)
        throw (0, util_1.FieldErrors)(componentErrors);
    const { maxCharacters, maxEmbeds, maxEmbedCharacters, maxAttachments } = util_1.Config.get().limits.message;
    const errors = {};
    if (opts.content && opts.content.length > maxCharacters)
        errors.content = {
            code: "BASE_TYPE_MAX_LENGTH",
            message: `Must be ${maxCharacters} or fewer in length.`,
        };
    if ((opts.attachments?.length ?? 0) > maxAttachments)
        errors.attachments = {
            code: "BASE_TYPE_MAX_LENGTH",
            message: `Must be ${maxAttachments} or fewer in length.`,
        };
    const embeds = opts.embeds ?? [];
    if (embeds.length > maxEmbeds)
        errors.embeds = {
            code: "BASE_TYPE_MAX_LENGTH",
            message: `Must be ${maxEmbeds} or fewer in length.`,
        };
    else if ((0, FieldCaps_1.embedCharacterCount)(embeds) > maxEmbedCharacters)
        errors.embeds = {
            code: "MAX_EMBED_SIZE_EXCEEDED",
            message: `Embed size exceeds maximum size of ${maxEmbedCharacters}`,
        };
    if (Object.keys(errors).length)
        throw (0, util_1.FieldErrors)(errors);
}
async function handleMessage(opts, known = {}) {
    const conf = util_1.Config.get();
    if (opts.content !== undefined)
        opts.content = (0, extensions_1.normalizeLineEndings)(opts.content);
    checkMessageLimits(opts);
    if (opts.components && known.componentsChanged !== false)
        handleComps(opts.components, opts.flags || 0);
    const channel = known.channel?.recipients && known.channel.id === opts.channel_id
        ? known.channel
        : await database_1.Channel.findOneOrFail({
            where: { id: opts.channel_id },
            relations: { recipients: true },
        });
    if (!channel || !opts.channel_id)
        throw new HTTPError_1.HTTPError("Channel not found", 404);
    if (opts.author_id && !opts.webhook_id && !opts.interaction_metadata && !opts.encrypted && [schemas_1.MessageType.DEFAULT, schemas_1.MessageType.REPLY].includes(opts.type ?? schemas_1.MessageType.DEFAULT))
        await (0, instanceAutomod_1.enforceMessageAutomod)({
            user_id: opts.author_id,
            text: [opts.content, opts.poll?.question?.text, ...(opts.poll?.answers ?? []).map((answer) => answer.poll_media?.text)].filter(Boolean).join("\n"),
            edit: !!opts.edited_timestamp,
            guild_id: channel.guild_id,
            channel_id: channel.id,
            message_id: opts.id,
        });
    const authorPermission = opts.author_id && !opts.webhook_id && !opts.interaction_metadata ? known.permission : undefined;
    let permission = null;
    const limit = channel.rate_limit_per_user;
    const isEdit = !!opts.edited_timestamp;
    if (limit && !isEdit && !opts.webhook_id && !opts.interaction_metadata && opts.author_id) {
        permission = authorPermission ?? (await (0, util_1.getPermission)(opts.author_id, channel.guild_id, channel));
        await (0, Slowmode_1.assertMessageSlowmode)(channel, opts.author_id, permission);
    }
    const stickers = opts.sticker_ids ? await database_1.Sticker.find({ where: { id: (0, typeorm_1.In)(opts.sticker_ids) } }) : undefined;
    const message = database_1.Message.create({
        ...opts,
        message_reference: opts.message_reference ?? undefined,
        poll: opts.poll,
        sticker_items: stickers,
        guild_id: channel.guild_id,
        channel_id: opts.channel_id,
        attachments: [],
        embeds: opts.embeds || [],
        reactions: opts.reactions || [],
        type: opts.type ?? 0,
        mentions: [],
        components: opts.components ?? undefined, // Fix Discord-Go?
    });
    message.channel = channel;
    await processMessageOptionAttachments(opts, message);
    await (0, e2ee_1.applyE2eeToMessage)(opts, channel, message);
    if (opts.author_id) {
        message.author = await database_1.User.findOneOrFail({
            where: { id: opts.author_id },
        });
        const rights = await (0, util_1.effectiveRights)(message.author.id, message.author.rights);
        message.author.clean_data();
        rights.hasThrow("SEND_MESSAGES");
    }
    const ephermal = (message.flags & (1 << 6)) !== 0;
    if (!known.deferChannelUpdates && !isEdit && !ephermal && channel.isThread() && message.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE && message.id !== channel.id) {
        const rep = database_1.Channel.getRepository();
        await rep.increment({ id: channel.id }, "message_count", 1);
        await rep.increment({ id: channel.id }, "total_message_sent", 1);
        channel.message_count = (channel.message_count ?? 0) + 1;
        channel.total_message_sent = (channel.total_message_sent ?? 0) + 1;
    }
    if (!known.deferChannelUpdates && !isEdit && !ephermal) {
        channel.last_message_id = message.id;
        await database_1.Channel.advanceLastMessage(channel.id, message.id);
    }
    // TODO: Removed cloud attachment handling being inline - handle components!
    if (opts.application_id) {
        message.application = await database_1.Application.findOneOrFail({
            where: { id: opts.application_id },
        });
    }
    if (opts.webhook_id) {
        message.webhook = await database_1.Webhook.findOneOrFail({
            where: { id: opts.webhook_id },
        });
        message.author =
            (await database_1.User.findOne({
                where: { id: opts.webhook_id },
            })) || undefined;
        if (!message.author) {
            message.author = database_1.User.create({
                id: opts.webhook_id,
                username: message.webhook.name,
                discriminator: "0000",
                avatar: message.webhook.avatar,
                public_flags: 0,
                premium: false,
                premium_type: 0,
                bot: true,
                created_at: new Date(),
                verified: true,
                rights: "0",
                data: {
                    valid_tokens_since: new Date(),
                },
            });
            await message.author.save();
        }
        else if (message.author.username !== message.webhook.name || (message.author.avatar ?? null) !== (message.webhook.avatar ?? null)) {
            message.author.username = message.webhook.name;
            message.author.avatar = message.webhook.avatar;
            await database_1.User.update({ id: message.author.id }, { username: message.author.username, avatar: message.author.avatar ?? (() => "NULL") });
        }
        if (!isEdit)
            message.avatar = message.webhook.avatar ?? undefined;
        if (opts.username) {
            message.username = opts.username;
            message.author.username = message.username;
        }
        if (opts.avatar_url && URL.canParse(opts.avatar_url) && /^https?:$/.test(new URL(opts.avatar_url).protocol)) {
            const avatar = await (0, util_1.fetchPublicUrl)(opts.avatar_url, { signal: AbortSignal.timeout(10_000) })
                .then(async (res) => {
                const type = res.headers.get("content-type");
                if (!res.ok || !type?.startsWith("image/"))
                    return undefined;
                const base64 = Buffer.from(await res.arrayBuffer()).toString("base64");
                return (0, util_1.handleFile)(`/avatars/${opts.webhook_id}`, `data:${type};base64,${base64}`, `webhook:${opts.webhook_id}`);
            })
                .catch(() => undefined);
            if (avatar) {
                message.avatar = avatar;
                message.author.avatar = avatar;
            }
        }
    }
    else {
        if (!permission && opts.interaction_metadata) {
            const appPermission = await (0, util_1.getPermission)(opts.author_id, channel.guild_id, channel).catch(() => null);
            permission = new util_1.Permissions((appPermission?.bitfield ?? 0n) |
                new util_1.Permissions(["VIEW_CHANNEL", "SEND_MESSAGES", "EMBED_LINKS", "ATTACH_FILES", "READ_MESSAGE_HISTORY", "USE_EXTERNAL_EMOJIS", "USE_EXTERNAL_STICKERS"])
                    .bitfield);
            if (appPermission)
                permission.cache = appPermission.cache;
        }
        permission ||= authorPermission ?? (await (0, util_1.getPermission)(opts.author_id, channel.guild_id, channel));
        if (permission === null)
            throw new HTTPError_1.HTTPError("permission was null after getPermission", 500);
        permission.hasThrow("SEND_MESSAGES");
        if (permission.cache.member) {
            message.member = permission.cache.member;
        }
        if (opts.tts)
            permission.hasThrow("SEND_TTS_MESSAGES");
        if (opts.message_reference?.type === schemas_1.MessageReferenceType.FORWARD) {
            const { message_id, channel_id } = opts.message_reference;
            if (!message_id || !channel_id)
                throw new HTTPError_1.HTTPError("Forwards require message_id and channel_id", 400);
            const source = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
            const sourcePermission = await (0, util_1.getPermission)(opts.author_id, source.guild_id, source);
            sourcePermission.hasThrow("VIEW_CHANNEL");
            sourcePermission.hasThrow("READ_MESSAGE_HISTORY");
            const forwarded = await database_1.Message.findOneOrFail({
                where: { id: message_id, channel_id },
                relations: { mentions: true, mention_roles: true, attachments: true, sticker_items: true },
            });
            message.message_reference = {
                type: schemas_1.MessageReferenceType.FORWARD,
                message_id,
                channel_id,
                guild_id: source.guild_id ?? undefined,
            };
            message.message_snapshots = [forwarded.toSnapshot()];
            message.referenced_message = undefined;
            message.type = schemas_1.MessageType.DEFAULT;
        }
        else if (opts.message_reference) {
            permission.hasThrow("READ_MESSAGE_HISTORY");
            if (!opts.message_reference.guild_id && channel.guild_id)
                opts.message_reference.guild_id = channel.guild_id;
            if (!opts.message_reference.channel_id)
                opts.message_reference.channel_id = opts.channel_id;
            if ((opts.message_reference.guild_id ?? null) !== (channel.guild_id ?? null))
                throw new HTTPError_1.HTTPError("You can only reference messages from this guild");
            if (opts.message_reference.channel_id !== opts.channel_id && opts.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE && opts.type !== schemas_1.MessageType.THREAD_CREATED)
                throw new HTTPError_1.HTTPError("You can only reference messages from this channel");
            message.message_reference = opts.message_reference;
            if (message.message_reference.message_id) {
                const referenced = await database_1.Message.findOne({
                    where: {
                        id: opts.message_reference.message_id,
                    },
                    relations: {
                        author: true,
                        webhook: true,
                        application: true,
                        mentions: true,
                        mention_roles: true,
                        mention_channels: true,
                        sticker_items: true,
                        attachments: true,
                    },
                });
                if (!referenced && opts.message_reference.fail_if_not_exists !== false)
                    throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
                if (referenced && (referenced.guild_id ?? null) !== (channel.guild_id ?? null))
                    throw new HTTPError_1.HTTPError("You can only reference messages from this guild");
                if (referenced && referenced.channel_id !== opts.message_reference.channel_id && opts.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE)
                    throw new HTTPError_1.HTTPError("Referenced message not found in the specified channel", 404);
                if (referenced)
                    message.referenced_message = referenced;
                else
                    message.message_reference = undefined;
                if (referenced && opts.type === schemas_1.MessageType.THREAD_STARTER_MESSAGE)
                    await database_1.Message.fillReplies([referenced]);
            }
            if (message.message_reference &&
                schemas_1.MessageType.THREAD_STARTER_MESSAGE !== message.type &&
                schemas_1.MessageType.THREAD_CREATED !== message.type &&
                schemas_1.MessageType.POLL_RESULT !== message.type)
                message.type = schemas_1.MessageType.REPLY;
        }
    }
    // TODO: stickers/activity
    if (!allow_empty &&
        !((opts.flags ?? 0) & Number(util_1.MessageFlags.FLAGS.LOADING)) &&
        !opts.content &&
        !opts.embeds?.length &&
        !opts.attachments?.length &&
        !opts.sticker_ids?.length &&
        !opts.poll &&
        !opts.components?.length &&
        opts.message_reference?.type != 1 &&
        opts.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE) {
        console.log("[Message] Rejecting empty message:", opts, message);
        throw new HTTPError_1.HTTPError("Empty messages are not allowed", 50006);
    }
    message.content = opts.content?.trim();
    message.soundboard_sounds = await (0, Soundboard_1.resolveSoundmoji)(message.content);
    if (message.poll) {
        message.poll.results = { answer_counts: [], is_finalized: false };
        if (opts.poll?.duration) {
            message.poll.expiry = new Date(Date.now() + opts.poll.duration * 3600000);
        }
        if (opts.poll?.answers) {
            if (opts.poll.answers.length < 1 || opts.poll.answers.length > 10) {
                const errors = {};
                errors["poll"] = (0, util_1.makeObjectErrorContent)("BASE_TYPE_BAD_LENGTH", "Must be between 1 and 10 in length.");
                throw new util_1.FieldError(50035, "Invalid form body", errors);
            }
            for (let i = 0; i < opts.poll.answers.length; i++) {
                message.poll.answers[i].answer_id = i + 1;
            }
        }
    }
    resolveMessageComponentAttachments(message.components, message.attachments ?? []);
    await handleMessageMentionsAsync(message, opts.allowed_mentions, isEdit, !opts.webhook_id && !opts.interaction_metadata ? (permission ?? undefined) : undefined);
    const attachmentIndices = new Map(message.attachments?.map((attachment, index) => [`attachment://${attachment.filename}`, index]));
    const attachmentsToRemove = new Set();
    function fetchAttachment(url) {
        if (url == undefined) {
            return undefined;
        }
        const index = attachmentIndices.get(url);
        if (index === undefined) {
            return undefined;
        }
        const attachment = message.attachments?.[index];
        if (attachment === undefined) {
            return undefined;
        }
        attachmentsToRemove.add(index);
        return attachment;
    }
    for (const embed of message.embeds) {
        embed.type ||= schemas_1.EmbedType.rich;
        const footer = embed.footer;
        const footerAttachment = fetchAttachment(footer?.icon_url);
        if (footerAttachment !== undefined) {
            footer.icon_url = footerAttachment.toJSON().url;
            footer.proxy_icon_url = footerAttachment.toJSON().proxy_url;
        }
        const image = embed.image;
        const imageAttachment = fetchAttachment(image?.url);
        if (imageAttachment !== undefined) {
            image.url = imageAttachment.toJSON().url;
            image.proxy_url = imageAttachment.toJSON().proxy_url;
            if (imageAttachment.width && imageAttachment.height) {
                image.width = imageAttachment.width;
                image.height = imageAttachment.height;
            }
        }
        const author = embed.author;
        const authorAttachment = fetchAttachment(author?.icon_url);
        if (authorAttachment !== undefined) {
            author.icon_url = authorAttachment.toJSON().url;
            author.proxy_icon_url = authorAttachment.toJSON().proxy_url;
        }
    }
    message.attachments = message.attachments?.filter((_, index) => !attachmentsToRemove.has(index));
    // TODO: check and put it all in the body
    return message;
}
// TODO: cache link result in db
function postHandleMessage(message, permission) {
    return (0, util_1.trackBackground)(handlePostedMessage(message, permission));
}
async function handlePostedMessage(message, permission) {
    message.clean_data();
    message.embeds ??= [];
    message.embeds.forEach((embed) => {
        // we need to handle false-y values (empty string) here, so cant use ??=
        embed.type ||= schemas_1.EmbedType.rich;
    });
    await (0, EmbedHandlers_1.fillComponentMedia)(message);
    if (message.isWebhook || (permission ?? (await (0, util_1.getPermission)(message.author_id, message.channel.guild_id, message.channel_id))).has(util_1.Permissions.FLAGS.EMBED_LINKS))
        await (0, EmbedHandlers_1.fillMessageUrlEmbeds)(message);
}
async function syncCrosspostCopies(source, deleted = false) {
    if (!(source.flags & Number(util_1.MessageFlags.FLAGS.CROSSPOSTED)))
        return;
    const copies = await database_1.Message.find({
        where: {
            message_reference: (0, typeorm_1.Raw)((alias) => `${alias} ->> 'message_id' = :source_id`, {
                source_id: source.id,
            }),
        },
        relations: { channel: true, webhook: true },
    });
    for (const copy of copies.filter((c) => c.flags & Number(util_1.MessageFlags.FLAGS.IS_CROSSPOST))) {
        if (deleted) {
            copy.flags |= Number(util_1.MessageFlags.FLAGS.SOURCE_MESSAGE_DELETED);
            copy.content = "";
            copy.embeds = [];
        }
        else {
            copy.content = source.content;
            copy.embeds = (source.embeds ?? []).filter((embed) => embed.type === schemas_1.EmbedType.rich);
            copy.edited_timestamp = source.edited_timestamp ?? new Date();
        }
        await database_1.Message.update({ id: copy.id }, {
            flags: copy.flags,
            content: copy.content,
            embeds: copy.embeds,
            edited_timestamp: copy.edited_timestamp,
        });
        await (0, util_1.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id: copy.channel_id,
            data: { ...copy.toJSON(), nonce: undefined },
        });
        if (!deleted)
            postHandleMessage(copy).catch((e) => console.error("[Crosspost] post-message handler failed", e));
    }
}
async function sendMessage(opts) {
    const message = await handleMessage({ ...opts, timestamp: new Date() });
    const ephemeral = (message.flags & Number(util_1.MessageFlags.FLAGS.EPHEMERAL)) !== 0;
    await (0, database_1.getDatabase)()?.transaction(async (entityManager) => {
        await entityManager.save(message);
        await entityManager.save(message.channel);
        if (message.attachments && message.attachments.length > 0)
            await entityManager.save(message.attachments);
    });
    (0, polls_1.scheduleSavedPoll)(message);
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "MESSAGE_CREATE",
            ...(ephemeral ? { user_id: message.interaction_metadata?.user_id } : { channel_id: message.channel_id }),
            data: { ...message.toJSON(), nonce: message.nonce ?? undefined },
        }),
    ]);
    // no await as it should catch error non-blockingly
    postHandleMessage(message).catch((e) => console.error("[Message] post-message handler failed", e));
    return message;
}
// Makes for concise code, inspired by Nix' lib.trace
function logPassthru(obj, ...data) {
    console.log(...data);
    return obj;
}
async function processMessageOptionAttachments(source, destination) {
    if (!source.attachments || source.attachments.length == 0)
        return;
    const logp = `[Message/${destination.id}/Attachments]`;
    console.log("[Message] Processing attachments for message", source.id, "->", source.attachments);
    const tasks = source.attachments?.map(async (src) => {
        if (src instanceof database_1.Attachment)
            return logPassthru(src, logp, `Got Attachment instance`);
        if (isCloudAttachment(src)) {
            const result = logPassthru(await convertCloudAttachmentToAttachment(src, destination.channel_id, destination.id, destination.author_id), logp, "Got MessageCreateCloudAttachment contents");
            result.flags = 0;
            result.flags |= (src.is_clip ? 1 : 0) * schemas_1.AttachmentFlags.IS_CLIP;
            result.flags |= (src.is_remix ? 1 : 0) * schemas_1.AttachmentFlags.IS_REMIX;
            result.flags |= (src.is_thumbnail ? 1 : 0) * schemas_1.AttachmentFlags.IS_THUMBNAIL;
            result.flags |= (src.is_spoiler ? 1 : 0) * schemas_1.AttachmentFlags.IS_SPOILER;
            return logPassthru(result, logp, "Got MessageCreateCloudAttachment contents");
        }
        if (isInternalCdnAttachment(src)) {
            const result = database_1.Attachment.create({
                ...src,
            });
            // result.flags = 0 as AttachmentFlags;
            // result.flags &= (src.is_clip ? 1 : 0) * (AttachmentFlags.IS_CLIP as number);
            // result.flags &= (src.is_remix ? 1 : 0) * (AttachmentFlags.IS_REMIX as number);
            // result.flags &= (src.is_thumbnail ? 1 : 0) * (AttachmentFlags.IS_THUMBNAIL as number);
            // result.flags &= (src.is_spoiler ? 1 : 0) * (AttachmentFlags.IS_SPOILER as number);
            return result;
        }
        throw new Error(logp + " Unhandled attachment: " + JSON.stringify(src));
    });
    destination.attachments = [];
    for (const task of tasks) {
        destination.attachments.push(await task);
    }
}
function isCloudAttachment(attachment) {
    return "uploaded_filename" in attachment;
}
function isInternalCdnAttachment(attachment) {
    return "url" in attachment;
}
async function convertCloudAttachmentToAttachment(cloudAttachmentReference, destinationChannelId, destinationMessageId, actorId) {
    const numericId = (value) => typeof value === "string" && /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
    if (!numericId(actorId) || !numericId(destinationChannelId) || !numericId(destinationMessageId))
        throw new HTTPError_1.HTTPError("Attachment is unavailable", 404);
    const path = cloudAttachmentReference.uploaded_filename;
    if (typeof path !== "string" || !/^\d{1,19}\/[A-Za-z0-9_-]{1,256}\/[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9._-]{1,255}$/.test(path))
        throw new HTTPError_1.HTTPError("Attachment is unavailable", 404);
    const cloudAttachment = await database_1.CloudAttachment.findOne({
        where: { uploadFilename: path, userId: actorId, channelId: destinationChannelId },
    });
    const [channelId, , slot, filename] = path.split("/");
    if (!cloudAttachment ||
        channelId !== destinationChannelId ||
        slot !== cloudAttachment.userAttachmentId ||
        filename !== cloudAttachment.userFilename ||
        filename === "." ||
        filename === ".." ||
        !Number.isSafeInteger(cloudAttachment.size) ||
        cloudAttachment.size < 0)
        throw new HTTPError_1.HTTPError("Attachment is unavailable", 404);
    const permission = await (0, util_1.getPermission)(actorId, undefined, destinationChannelId);
    if (!permission.has(util_1.Permissions.FLAGS.VIEW_CHANNEL) || !permission.has(util_1.Permissions.FLAGS.ATTACH_FILES))
        throw new HTTPError_1.HTTPError("Missing attachment permissions", 403);
    const realAtt = database_1.Attachment.create({
        channel_id: destinationChannelId,
        message_id: destinationMessageId,
        filename: cloudAttachment.userFilename,
        size: cloudAttachment.size,
        height: cloudAttachment.height,
        width: cloudAttachment.width,
        content_type: cloudAttachment.contentType || cloudAttachment.userOriginalContentType,
        title: cloudAttachmentReference.title,
        duration_secs: cloudAttachmentReference.duration_secs,
        clip_created_at: cloudAttachmentReference.clip_created_at,
        description: cloudAttachmentReference.description,
        waveform: cloudAttachmentReference.waveform,
    });
    const cloneResponse = await fetch(`${util_1.Config.get().cdn.endpointPrivate?.replace(/\/+$/, "")}/attachments/${cloudAttachment.uploadFilename}/clone_to_message/${destinationMessageId}?channel_id=${destinationChannelId}&attachment_id=${realAtt.id}`, {
        method: "POST",
        headers: {
            signature: util_1.Config.get().security.requestSignature || "",
        },
        signal: AbortSignal.timeout(30000),
    });
    if (!cloneResponse.ok) {
        console.error(`[Message] Failed to clone attachment ${cloudAttachment.userFilename} to message ${destinationMessageId}`);
        throw new HTTPError_1.HTTPError("Failed to process attachment: " + (await cloneResponse.text()), 500);
    }
    const cloneRespBody = (await cloneResponse.json());
    return realAtt;
}
async function handleMessageMentionsAsync(message, allowed, isEdit = false, authorPermission) {
    const sw = extensions_1.Stopwatch.startNew(), totalSw = extensions_1.Stopwatch.startNew();
    const trace = { micros: 0, calls: [] };
    const traceRoot = ["handleMessageMentionsAsync", trace];
    const channel = message.channel?.id === message.channel_id && message.channel.recipients
        ? message.channel
        : await database_1.Channel.findOneOrFail({
            where: { id: message.channel_id },
            relations: { recipients: true },
        });
    trace.calls.push(`getChannel(${channel.id})`, {
        micros: sw.getElapsedAndReset().totalMicroseconds,
    });
    const permissionTargetId = message.isWebhook ? message.webhook?.application_id : (message.author_id ?? message.author?.id);
    const permission = permissionTargetId != null
        ? !message.isWebhook && authorPermission
            ? authorPermission
            : await (0, util_1.getPermission)(permissionTargetId, channel.guild_id, channel)
        : message.guild_id != null
            ? new util_1.Permissions((await database_1.Role.findOneOrFail({ where: { id: message.guild_id ?? message.guild?.id } })).permissions)
            : util_1.Permissions.DEFAULT_DM_PERMISSIONS;
    trace.calls.push(`getPermissions`, { micros: sw.getElapsedAndReset().totalMicroseconds });
    let content = message.flags & ComponentValidation_1.COMPONENTS_V2 ? (0, ComponentValidation_1.messageComponentText)(message.components) : message.content;
    // TODO: sets
    // root@Rory - 20/02/2023 - This breaks channel mentions in test client. We're not sure this was used in older clients.
    //const mention_channel_ids = [] as string[];
    let mention_everyone = false;
    let mention_here = false;
    const mention_user_id_set = new Set();
    const mention_role_id_set = new Set();
    let mentionedRoles = [];
    if (content) {
        const contentSw = extensions_1.Stopwatch.startNew();
        const contentTrace = { micros: 0, calls: [] };
        // TODO: explicit-only mentions
        // TODO: make mentions lazy
        content = content.replace(/ *`[^)]*` */g, ""); // remove codeblocks
        // root@Rory - 20/02/2023 - This breaks channel mentions in test client. We're not sure this was used in older clients.
        /*for (const [, mention] of content.matchAll(CHANNEL_MENTION)) {
            if (!mention_channel_ids.includes(mention))
                mention_channel_ids.push(mention);
        }*/
        contentTrace.calls.push("filterCodeblocks", {
            micros: sw.getElapsedAndReset().totalMicroseconds,
        });
        const allows = (kind, list) => (id) => !allowed || allowed.parse?.includes(kind) || (!!id && !!list?.includes(id));
        const allowsUser = allows("users", allowed?.users);
        const allowsRole = allows("roles", allowed?.roles);
        for (const [, mention] of content.matchAll(util_1.USER_MENTION))
            if (allowsUser(mention))
                mention_user_id_set.add(mention);
        for (const [, mention] of content.matchAll(util_1.ROLE_MENTION))
            if (allowsRole(mention))
                mention_role_id_set.add(mention);
        if (allows("everyone")() &&
            (message.webhook?.id || message.webhook_id || permission?.has("MENTION_EVERYONE") || channel.type === schemas_1.ChannelType.DM || channel.type === schemas_1.ChannelType.GROUP_DM)) {
            mention_everyone = !!content.match(util_1.EVERYONE_MENTION);
            mention_here = !!content.match(util_1.HERE_MENTION);
        }
        contentTrace.calls.push("parseMentions", { micros: sw.getElapsedAndReset().totalMicroseconds });
        mentionedRoles =
            !channel.guild_id || !mention_role_id_set.size
                ? []
                : await database_1.Role.find({
                    where: { id: (0, typeorm_1.In)(mention_role_id_set.values().toArray()), guild_id: channel.guild_id },
                });
        contentTrace.calls.push("queryMentionRoles", {
            micros: sw.getElapsedAndReset().totalMicroseconds,
        });
        //TODO: should this throw at all?
        if (mention_role_id_set.size != mentionedRoles.length) {
            const missingRoles = mention_role_id_set
                .values()
                .filter((x) => !mentionedRoles.find((r) => r.id == x))
                .toArray();
            throw new HTTPError_1.HTTPError("Mentioned invalid roles: " + missingRoles.join(", "), 500);
        }
        if (!(message.webhook?.id || message.webhook_id || permission?.has("MANAGE_ROLES"))) {
            mentionedRoles = mentionedRoles.filter((x) => x.mentionable);
            mention_role_id_set.clear();
            mentionedRoles.forEach((r) => mention_role_id_set.add(r.id));
        }
        contentTrace.calls.push("validateMentionRoles", {
            micros: sw.getElapsedAndReset().totalMicroseconds,
        });
        contentTrace.micros = contentSw.elapsed().totalMicroseconds;
        trace.calls.push("parseContent", contentTrace);
    }
    if (message.message_reference?.message_id && message.message_reference.type !== schemas_1.MessageReferenceType.FORWARD) {
        const loaded = message.referenced_message;
        const referencedMessage = loaded?.id === message.message_reference.message_id && loaded.channel_id === message.channel_id
            ? loaded
            : await database_1.Message.findOne({
                where: {
                    id: message.message_reference.message_id,
                    channel_id: message.channel_id,
                },
                relations: {
                    mentions: true,
                    mention_roles: true,
                },
            });
        if (referencedMessage && referencedMessage.author_id !== message.author_id && allowed?.replied_user !== false) {
            const repliedUser = referencedMessage.author?.id === referencedMessage.author_id ? referencedMessage.author : await database_1.User.findOne({ where: { id: referencedMessage.author_id } });
            if (repliedUser && !message.mentions.some((user) => user.id === repliedUser.id))
                message.mentions.push(repliedUser);
        }
        if (message.embeds[0]?.type === schemas_1.EmbedType.poll_result) {
            const author = await database_1.User.findOne({ where: { id: message.author_id } });
            if (author)
                message.mentions.push(author);
        }
        trace.calls.push("handleMessageReference", {
            micros: sw.getElapsedAndReset().totalMicroseconds,
        });
    }
    // root@Rory - 20/02/2023 - This breaks channel mentions in test client. We're not sure this was used in older clients.
    /*message.mention_channels = mention_channel_ids.map((x) =>
        Channel.create({ id: x }),
    );*/
    message.mention_roles = mention_role_id_set.size == 0 ? [] : mentionedRoles;
    const unresolvedUserIds = mention_user_id_set
        .values()
        .toArray()
        .filter((id) => !message.mentions.some((u) => u.id === id));
    const mentionedUsers = unresolvedUserIds.length ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(unresolvedUserIds) } }) : [];
    message.mentions = [...message.mentions, ...mentionedUsers];
    message.mention_everyone = mention_everyone || mention_here;
    trace.calls.push("fillMessageMentionProperties", {
        micros: sw.getElapsedAndReset().totalMicroseconds,
    });
    if (isEdit) {
        trace.calls.push("skipReadStatesForEdit", {
            micros: sw.getElapsedAndReset().totalMicroseconds,
        });
    }
    else if ((message.flags & (1 << 6)) !== 0) {
        // ephemeral messages
        const id = message.interaction_metadata?.user_id;
        if (id) {
            let pinged = mention_everyone || channel.type === schemas_1.ChannelType.DM || channel.type === schemas_1.ChannelType.GROUP_DM;
            if (!pinged)
                pinged = !!message.mentions.find((user) => user.id === id);
            // TODO: can we somehow rewrite this into an In(...) query?
            if (!pinged && message.mention_roles?.length)
                pinged =
                    (await database_1.Member.count({
                        where: {
                            id,
                            guild_id: channel.guild_id,
                            roles: { id: (0, typeorm_1.In)(message.mention_roles.map((r) => r.id)) },
                        },
                    })) > 0;
            if (pinged) {
                //stuff
            }
        }
        trace.calls.push("ephemeralPinged", { micros: sw.getElapsedAndReset().totalMicroseconds });
    }
    else {
        const users = await (0, notifications_1.getMentionedUsers)({
            channel,
            author_id: message.author_id ?? message.author?.id,
            user_ids: message.mentions.map((user) => user.id),
            role_ids: message.mention_roles.map((role) => role.id),
            everyone: mention_everyone,
            here: mention_here,
        });
        trace.calls.push("getMentionedUsers", { micros: sw.getElapsedAndReset().totalMicroseconds });
        if (users.size) {
            await (0, notifications_1.addMentions)(channel.id, users);
            trace.calls.push("updateMentionedUserReadStates", {
                micros: sw.getElapsedAndReset().totalMicroseconds,
            });
        }
    }
    trace.micros = totalSw.elapsed().totalMicroseconds;
    if (process.env.LOG_MENTION_TRACE === "true")
        new console.Console({ stdout: process.stdout, inspectOptions: { depth: 20 } }).log("Mention handling trace:", trace);
}
//# sourceMappingURL=Message.js.map