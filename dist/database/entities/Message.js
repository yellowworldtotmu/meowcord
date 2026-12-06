"use strict";
var Message_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Message = exports.MessageRelations = void 0;
const tslib_1 = require("tslib");
const User_1 = require("./User");
const Member_1 = require("./Member");
const Role_1 = require("./Role");
const Channel_1 = require("./Channel");
const Application_1 = require("./Application");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const Webhook_1 = require("./Webhook");
const Sticker_1 = require("./Sticker");
const Attachment_1 = require("./Attachment");
const Signing_1 = require("../../util/Signing");
const util_1 = require("@spacebar/util/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/util");
const Decorators_1 = require("@spacebar/util/util/Decorators");
exports.MessageRelations = ["author", "mentions", "mention_roles", "mention_channels", "sticker_items", "attachments"];
const MessageLinks = [
    { relation: "mentions", table: "message_user_mentions", column: "user_id" },
    { relation: "mention_roles", table: "message_role_mentions", column: "role_id" },
    { relation: "mention_channels", table: "message_channel_mentions", column: "channel_id" },
    { relation: "sticker_items", table: "message_stickers", column: "sticker_id" },
];
let Message = Message_1 = class Message extends BaseClass_1.BaseClass {
    channel_id;
    channel;
    thread_id;
    thread;
    guild_id;
    guild;
    author_id;
    author;
    member_id;
    member;
    webhook_id;
    webhook;
    application_id;
    application;
    content;
    timestamp;
    edited_timestamp;
    tts;
    mention_everyone;
    mentions;
    mention_roles;
    mention_channels;
    sticker_items;
    attachments;
    embeds;
    reactions;
    nonce;
    pinned_at;
    get pinned() {
        return this.pinned_at != null;
    }
    type;
    activity;
    flags;
    message_reference;
    referenced_message;
    interaction;
    interaction_metadata;
    components;
    poll;
    username;
    avatar;
    message_snapshots;
    encrypted;
    authorship;
    soundboard_sounds;
    call;
    get isWebhook() {
        return this.webhook_id != null && this.webhook != null;
    }
    static async mutate(where, fn) {
        return Message_1.getRepository().manager.transaction(async (manager) => {
            const message = await manager.findOne(Message_1, {
                where,
                lock: { mode: "pessimistic_write" },
            });
            const result = await fn(message);
            if (message)
                await manager.update(Message_1, { id: message.id }, { reactions: message.reactions, poll: message.poll });
            return result;
        });
    }
    static async loadRelations(messages, relations = [...exports.MessageRelations]) {
        if (!messages.length)
            return messages;
        const ids = messages.map((message) => message.id);
        const wanted = new Set(relations);
        const linked = MessageLinks.filter((link) => wanted.has(link.relation));
        const manager = Message_1.getRepository().manager;
        const authorIds = wanted.has("author") ? [...new Set(messages.map((message) => message.author_id).filter((id) => !!id))] : [];
        const [authors, links, attachments] = await Promise.all([
            authorIds.length ? User_1.User.find({ where: { id: (0, typeorm_1.In)(authorIds) } }) : [],
            linked.length
                ? manager.query(...manager.connection.driver.escapeQueryWithParameters(linked
                    .map(({ relation, table, column }) => `SELECT '${relation}' AS relation, message_id, ${column} AS target_id FROM ${table} WHERE message_id IN (:...ids)`)
                    .join(" UNION ALL "), { ids }))
                : [],
            wanted.has("attachments") ? Attachment_1.Attachment.find({ where: { message_id: (0, typeorm_1.In)(ids) } }) : [],
        ]);
        const rows = links.map((row) => ({
            relation: row.relation,
            message_id: String(row.message_id),
            target_id: String(row.target_id),
        }));
        const targets = (relation) => [...new Set(rows.filter((row) => row.relation === relation).map((row) => row.target_id))];
        const load = (relation, find) => {
            const wantedIds = targets(relation);
            return wantedIds.length ? find(wantedIds) : Promise.resolve([]);
        };
        const [users, roles, channels, stickers] = await Promise.all([
            load("mentions", (targetIds) => User_1.User.find({ where: { id: (0, typeorm_1.In)(targetIds) } })),
            load("mention_roles", (targetIds) => Role_1.Role.find({ where: { id: (0, typeorm_1.In)(targetIds) } })),
            load("mention_channels", (targetIds) => Channel_1.Channel.find({ where: { id: (0, typeorm_1.In)(targetIds) } })),
            load("sticker_items", (targetIds) => Sticker_1.Sticker.find({ where: { id: (0, typeorm_1.In)(targetIds) } })),
        ]);
        const found = {
            mentions: new Map(users.map((x) => [x.id, x])),
            mention_roles: new Map(roles.map((x) => [x.id, x])),
            mention_channels: new Map(channels.map((x) => [x.id, x])),
            sticker_items: new Map(stickers.map((x) => [x.id, x])),
        };
        const byAuthor = new Map(authors.map((author) => [author.id, author]));
        const byMessage = Map.groupBy(rows, (row) => `${row.relation}:${row.message_id}`);
        const attachmentsByMessage = Map.groupBy(attachments, (attachment) => String(attachment.message_id));
        for (const message of messages) {
            if (wanted.has("author") && message.author_id) {
                const author = byAuthor.get(message.author_id);
                if (author)
                    message.author = author;
            }
            for (const { relation } of linked)
                Object.assign(message, {
                    [relation]: (byMessage.get(`${relation}:${message.id}`) ?? []).map((row) => found[relation].get(row.target_id)).filter((target) => !!target),
                });
            if (wanted.has("attachments"))
                message.attachments = attachmentsByMessage.get(message.id) ?? [];
        }
        return messages;
    }
    static async fillReplies(messages) {
        const ms = messages
            .filter((msg) => msg.message_reference && !msg.referenced_message?.id && msg.message_reference.message_id)
            .filter((msg) => [schemas_1.MessageType.REPLY, schemas_1.MessageType.THREAD_STARTER_MESSAGE, schemas_1.MessageType.CONTEXT_MENU_COMMAND].includes(msg.type));
        if (!ms.length)
            return;
        const curMs = new Map(messages.map((m) => [m.id, m]));
        const neededIds = new Set(ms.map((m) => m.message_reference.message_id)).difference(curMs);
        if (neededIds.size) {
            const newMessages = await Message_1.loadRelations(await Message_1.find({ where: { id: (0, typeorm_1.In)([...neededIds]) } }), ["author", "mentions", "mention_roles", "mention_channels"]);
            newMessages.forEach((msg) => curMs.set(msg.id, msg));
        }
        for (const message of ms) {
            message.referenced_message = curMs.get(message.message_reference.message_id) || null;
        }
        const starterParents = ms.filter((m) => m.type === schemas_1.MessageType.THREAD_STARTER_MESSAGE && m.referenced_message).map((m) => m.referenced_message);
        if (starterParents.length)
            await Message_1.fillReplies(starterParents);
    }
    static publicReactions(reactions, userId) {
        return (reactions ?? []).map(({ emoji, user_ids, burst_user_ids, burst_colors }) => ({
            emoji,
            count: user_ids.length + (burst_user_ids?.length ?? 0),
            count_details: { burst: burst_user_ids?.length ?? 0, normal: user_ids.length },
            burst_colors: burst_colors ?? [],
            me: !!userId && user_ids.includes(userId),
            me_burst: !!userId && !!burst_user_ids?.includes(userId),
        }));
    }
    static publicPoll(poll, userId) {
        if (!poll)
            return undefined;
        const counts = (poll.results?.answer_counts ?? []);
        return {
            ...poll,
            layout_type: poll.layout_type ?? 1,
            results: {
                is_finalized: poll.results?.is_finalized ?? false,
                answer_counts: counts.map(({ id, count, voters }) => ({
                    id: Number(id),
                    count,
                    me_voted: !!userId && !!voters?.includes(userId),
                })),
            },
        };
    }
    toPublicJSON(userId) {
        return {
            ...this.toJSON(),
            reactions: Message_1.publicReactions(this.reactions, userId),
            poll: Message_1.publicPoll(this.poll, userId),
        };
    }
    toJSON(shallow = false) {
        // this.clean_data();
        return {
            ...this,
            channel_id: this.channel_id ?? this.channel.id,
            channel: undefined,
            message_snapshots: this.message_snapshots?.length ? this.message_snapshots : undefined,
            timestamp: this.timestamp.toISOString(),
            edited_timestamp: this.edited_timestamp ? this.edited_timestamp.toISOString() : null,
            author_id: undefined,
            member_id: undefined,
            authorship: undefined,
            username: undefined,
            avatar: undefined,
            webhook_id: this.webhook_id ?? undefined,
            application_id: this.application_id ?? undefined,
            mentions: this.mentions?.map((user) => {
                if (user && !user.toPublicUser)
                    console.trace("toPublic user missing!!!");
                return (user?.toPublicUser?.() ?? user ?? undefined);
            }),
            mention_roles: this.mention_roles?.map((role) => role.id) ?? [],
            mention_channels: this.mention_channels?.map((ch) => ch.toJSON()) ?? [],
            attachments: this.attachments?.map((att) => att.toJSON()) ?? [],
            nonce: this.encrypted && !this.encrypted.mid ? (this.nonce ?? undefined) : undefined,
            tts: this.tts ?? false,
            guild: undefined,
            webhook: undefined,
            interaction: this.interaction
                ? {
                    id: this.interaction.id,
                    type: this.interaction.type,
                    name: this.interaction.name,
                    user: this.interaction.user,
                }
                : undefined,
            interaction_metadata: this.interaction_metadata ?? undefined,
            reactions: undefined,
            sticker_items: this.sticker_items?.map(({ id, name, format_type }) => ({
                id,
                name,
                format_type,
            })),
            message_reference: this.message_reference ?? undefined,
            mention_everyone: this.mention_everyone ?? false,
            author: {
                ...(this.author?.toPartialUser() ?? undefined),
                // Webhooks
                username: this.username ?? this.author?.username ?? null,
                avatar: (this.webhook_id ? this.avatar : (this.avatar ?? this.author?.avatar)) ?? null,
            },
            activity: this.activity ?? undefined,
            application: this.activity && this.application
                ? {
                    id: this.application.id,
                    name: this.application.name,
                    icon: this.application.icon ?? null,
                    description: this.application.description,
                    cover_image: this.application.cover_image,
                }
                : undefined,
            components: (0, util_2.proxyComponentsMedia)(this.components ?? []),
            poll: Message_1.publicPoll(this.poll),
            call: this.call ?? undefined,
            content: this.content ?? "",
            embeds: (this.embeds ?? []).map((embed) => (0, util_2.proxyEmbedMedia)({ ...embed, type: embed.type || schemas_1.EmbedType.rich })),
            pinned: this.pinned,
            thread: this.thread ? this.thread.toJSON() : this.thread,
            referenced_message: shallow ? undefined : this.referenced_message === null ? null : this.referenced_message?.toJSON(this.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE),
            encrypted: this.encrypted ?? undefined,
            soundboard_sounds: this.soundboard_sounds?.length ? this.soundboard_sounds : undefined,
        };
    }
    toPartialMessage() {
        return {
            id: this.id,
            // lobby_id: this.lobby_id,
            channel_id: this.channel_id,
            type: this.type,
            content: this.content,
            author: this.author?.toPartialUser(),
            flags: this.flags,
            application_id: this.application_id,
            //channel: this.channel, // TODO: ephemeral DM channels
            // recipient_id: this.recipient_id, // TODO: ephemeral DM channels
        };
    }
    toSnapshot() {
        return {
            message: {
                attachments: this.attachments?.map((x) => x.toJSON()),
                components: (0, util_2.proxyComponentsMedia)(this.components ?? []),
                content: this.content,
                edited_timestamp: this.edited_timestamp,
                embeds: (this.embeds ?? []).map(util_2.proxyEmbedMedia),
                flags: this.flags,
                mention_roles: this.mention_roles?.map((x) => x.id),
                mentions: this.mentions.map((x) => x.toPublicUser()), // TODO: write a proper method for this
                timestamp: this.timestamp,
                type: this.type,
            },
        };
    }
    withSignedAttachments(data) {
        const cdn = util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
        const sign = (url) => {
            if (!url || !cdn || !url.startsWith(`${cdn}/attachments/`))
                return url;
            const unsigned = new URL(url);
            unsigned.search = "";
            return (0, Signing_1.getUrlSignature)(new Signing_1.NewUrlSignatureData({ ...data, url: unsigned.toString() }))
                .applyToUrl(unsigned)
                .toString();
        };
        function signMedia(media) {
            media.url = sign(media.url) ?? media.url;
            media.proxy_url = sign(media.proxy_url);
        }
        const json = this instanceof Message_1 ? this.toJSON() : this;
        const components = (0, util_2.proxyComponentsMedia)((this.components ?? json.components ?? []));
        return {
            ...json,
            attachments: (this.attachments ?? json.attachments)?.map((attachment) => {
                const { url } = attachment;
                return typeof url === "string" && cdn && !url.startsWith(`${cdn}/attachments/`) ? attachment : Attachment_1.Attachment.prototype.signUrls.call(attachment, data);
            }),
            components: components
                ? components.map((comp) => {
                    comp = structuredClone(comp);
                    if (comp.type === schemas_1.MessageComponentType.Section) {
                        const accessory = comp.accessory;
                        if (accessory.type === schemas_1.MessageComponentType.Thumbnail) {
                            signMedia(accessory.media);
                        }
                    }
                    else if (comp.type === schemas_1.MessageComponentType.MediaGallery) {
                        comp.items.forEach(({ media }) => signMedia(media));
                    }
                    else if (comp.type === schemas_1.MessageComponentType.File) {
                        signMedia(comp.file);
                    }
                    else if (comp.type === schemas_1.MessageComponentType.Container) {
                        for (const elm of comp.components) {
                            switch (elm.type) {
                                case schemas_1.MessageComponentType.Separator:
                                case schemas_1.MessageComponentType.TextDisplay:
                                case schemas_1.MessageComponentType.ActionRow:
                                    break;
                                case schemas_1.MessageComponentType.Section: {
                                    const accessory = elm.accessory;
                                    if (accessory.type === schemas_1.MessageComponentType.Thumbnail) {
                                        signMedia(accessory.media);
                                    }
                                    break;
                                }
                                case schemas_1.MessageComponentType.MediaGallery:
                                    elm.items.forEach(({ media }) => signMedia(media));
                                    break;
                                case schemas_1.MessageComponentType.File: {
                                    signMedia(elm.file);
                                    break;
                                }
                                default:
                                    elm;
                            }
                        }
                    }
                    return comp;
                })
                : json.components,
        };
    }
    static async createWithDefaults(opts) {
        const message = Message_1.create();
        if (!opts.author) {
            if (!opts.author_id)
                throw new Error("Either author or author_id must be provided to create a Message");
            opts.author = await User_1.User.findOneOrFail({ where: { id: opts.author_id } });
        }
        if (!opts.channel) {
            if (!opts.channel_id)
                throw new Error("Either channel or channel_id must be provided to create a Message");
            opts.channel = await Channel_1.Channel.findOneOrFail({ where: { id: opts.channel_id } });
            opts.guild_id ??= opts.channel.guild_id;
        }
        if (!opts.member_id)
            opts.member_id = message.author_id;
        if (!opts.member)
            opts.member = await Member_1.Member.findOneOrFail({ where: { id: opts.member_id } });
        if (!opts.guild) {
            if (opts.guild_id)
                opts.guild = await Guild_1.Guild.findOneOrFail({ where: { id: opts.guild_id } });
            else if (opts.channel?.guild?.id)
                opts.guild = opts.channel.guild;
            else if (opts.channel?.guild_id)
                opts.guild = await Guild_1.Guild.findOneOrFail({ where: { id: opts.channel.guild_id } });
            else if (opts.member?.guild?.id)
                opts.guild = opts.member.guild;
            else if (opts.member?.guild_id)
                opts.guild = await Guild_1.Guild.findOneOrFail({ where: { id: opts.member.guild_id } });
            else
                throw new Error("Either guild, guild_id, channel.guild, channel.guild_id, member.guild or member.guild_id must be provided to create a Message");
        }
        // try 2 now that we have a guild
        if (!opts.member)
            opts.member = await Member_1.Member.findOneOrFail({
                where: { id: opts.author.id, guild_id: opts.guild.id },
            });
        // set reply type if a message if referenced
        if (opts.message_reference && !opts.type)
            message.type = schemas_1.MessageType.REPLY;
        // backpropagate ids
        opts.channel_id = opts.channel.id;
        opts.guild_id = opts.guild.id;
        opts.author_id = opts.author.id;
        opts.member_id = opts.member.id;
        opts.webhook_id = opts.webhook?.id;
        opts.application_id = opts.application?.id;
        delete opts.member;
        Object.assign(message, {
            tts: false,
            embeds: [],
            reactions: [],
            flags: 0,
            type: 0,
            timestamp: new Date(),
            ...opts,
        });
        return message;
    }
    static addDefault(options) {
        if (options.where) {
            const arr = options.where instanceof Array ? options.where : [options.where];
            for (const thing of arr) {
                if (!("flags" in thing)) {
                    thing.flags = (0, typeorm_1.Not)((0, typeorm_1.Raw)((alias) => `${alias} & ${util_2.MessageFlags.FLAGS.EPHEMERAL} = ${util_2.MessageFlags.FLAGS.EPHEMERAL}`));
                }
            }
        }
    }
};
exports.Message = Message;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        createForeignKeyConstraints: false,
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Message.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", String)
], Message.prototype, "thread_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "thread_id", foreignKeyConstraintName: "FK_message_thread_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "SET NULL",
    }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Message.prototype, "thread", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", String)
], Message.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, {
        createForeignKeyConstraints: false,
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Message.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)(),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "author_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "author_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_message_author_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Message.prototype, "author", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "member_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "member_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_message_member_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Member_1.Member)
], Message.prototype, "member", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", String)
], Message.prototype, "webhook_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "webhook_id" }),
    (0, typeorm_1.ManyToOne)(() => Webhook_1.Webhook, { createForeignKeyConstraints: false }),
    tslib_1.__metadata("design:type", Webhook_1.Webhook)
], Message.prototype, "webhook", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "application_id", foreignKeyConstraintName: "FK_message_application_id" }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application),
    tslib_1.__metadata("design:type", Application_1.Application)
], Message.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "content", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.CreateDateColumn)(),
    tslib_1.__metadata("design:type", Date)
], Message.prototype, "timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Date)
], Message.prototype, "edited_timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Message.prototype, "tts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Message.prototype, "mention_everyone", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinTable)({
        name: "message_user_mentions",
        joinColumn: {
            name: "message_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_mentions_message_id",
        },
        inverseJoinColumn: {
            name: "user_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_mentions_user_id",
        },
    }),
    (0, typeorm_1.ManyToMany)(() => User_1.User),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "mentions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinTable)({
        name: "message_role_mentions",
        joinColumn: {
            name: "message_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_role_mentions_message_id",
        },
        inverseJoinColumn: {
            name: "role_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_role_mentions_role_id",
        },
    }),
    (0, typeorm_1.ManyToMany)(() => Role_1.Role),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "mention_roles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinTable)({
        name: "message_channel_mentions",
        joinColumn: {
            name: "message_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_channel_mentions_message_id",
        },
        inverseJoinColumn: {
            name: "channel_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_channel_mentions_channel_id",
        },
    }),
    (0, typeorm_1.ManyToMany)(() => Channel_1.Channel),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "mention_channels", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinTable)({
        name: "message_stickers",
        joinColumn: {
            name: "message_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_stickers_message_id",
        },
        inverseJoinColumn: {
            name: "sticker_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_message_stickers_sticker_id",
        },
    }),
    (0, typeorm_1.ManyToMany)(() => Sticker_1.Sticker, { cascade: true, onDelete: "CASCADE" }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "sticker_items", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Attachment_1.Attachment, (attachment) => attachment.message, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "attachments", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "embeds", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "reactions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", String)
], Message.prototype, "nonce", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: Date }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "pinned_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Message.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "activity", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Message.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "message_reference", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "message_reference_id",
        foreignKeyConstraintName: "FK_message_message_reference_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Message_1, { onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "referenced_message", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "interaction", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "interaction_metadata", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "components", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    Decorators_1.JsonRemoveEmpty,
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "poll", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "username", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Message.prototype, "avatar", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "[]", type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], Message.prototype, "message_snapshots", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "encrypted", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "authorship", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "soundboard_sounds", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Message.prototype, "call", void 0);
exports.Message = Message = Message_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "messages",
    }),
    (0, typeorm_1.Index)(["channel_id", "id"], { unique: true })
], Message);
//@ts-expect-error It works but TS types hate it
Message.findOneOrFail = function (options) {
    Message.addDefault(options);
    //@ts-expect-error how to use generics on call, who knows!
    return typeorm_1.BaseEntity.findOneOrFail.call(Message, options);
};
//@ts-expect-error It works but TS types hate it
Message.findOne = function (options) {
    Message.addDefault(options);
    //@ts-expect-error how to use generics on call, who knows!
    return typeorm_1.BaseEntity.findOne.call(Message, options);
};
//@ts-expect-error It works but TS types hate it
Message.find = function (options) {
    Message.addDefault(options);
    //@ts-expect-error how to use generics on call, who knows!
    return typeorm_1.BaseEntity.find.call(Message, options);
};
//# sourceMappingURL=Message.js.map