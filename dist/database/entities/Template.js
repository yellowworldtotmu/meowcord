"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Template = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
const extensions_1 = require("@spacebar/extensions");
let Template = class Template extends BaseClass_1.BaseClass {
    code;
    name;
    description;
    usage_count;
    creator_id;
    creator;
    created_at;
    updated_at;
    source_guild_id;
    source_guild;
    serialized_source_guild;
    static generateCode() {
        return extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 12);
    }
    static serializeGuild(guild) {
        const roles = [...(guild.roles ?? [])].sort((a, b) => a.position - b.position);
        const roleIndex = new Map(roles.map((role, index) => [role.id, index]));
        const order = guild.channel_ordering ?? [];
        const channels = [...(guild.channels ?? [])].filter((c) => !c.isThread()).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        const channelIndex = new Map(channels.map((channel, index) => [channel.id, index + 1]));
        const mapChannel = (id) => (id ? (channelIndex.get(id) ?? null) : null);
        return {
            name: guild.name,
            description: guild.description ?? null,
            region: guild.region,
            verification_level: guild.verification_level,
            default_message_notifications: guild.default_message_notifications,
            explicit_content_filter: guild.explicit_content_filter,
            preferred_locale: guild.preferred_locale,
            afk_timeout: guild.afk_timeout,
            roles: roles.map((role, index) => ({
                id: index,
                name: role.name,
                permissions: role.permissions,
                color: role.color,
                colors: role.colors,
                hoist: role.hoist,
                mentionable: role.mentionable,
                icon: role.icon ?? null,
                unicode_emoji: role.unicode_emoji ?? null,
            })),
            channels: channels.map((channel, index) => ({
                id: index + 1,
                type: channel.type,
                name: channel.name,
                position: index,
                topic: channel.topic ?? null,
                bitrate: channel.bitrate,
                user_limit: channel.user_limit,
                nsfw: channel.nsfw ?? false,
                rate_limit_per_user: channel.rate_limit_per_user ?? 0,
                parent_id: mapChannel(channel.parent_id),
                default_auto_archive_duration: channel.default_auto_archive_duration ?? null,
                default_thread_rate_limit_per_user: channel.default_thread_rate_limit_per_user ?? null,
                available_tags: channel.available_tags?.map((tag) => ({
                    name: tag.name,
                    emoji_id: tag.emoji_id,
                    emoji_name: tag.emoji_name,
                    moderated: tag.moderated,
                })) ?? null,
                permission_overwrites: (channel.permission_overwrites ?? [])
                    .filter((overwrite) => overwrite.type === 0 && roleIndex.has(overwrite.id))
                    .map((overwrite) => ({
                    id: roleIndex.get(overwrite.id),
                    type: 0,
                    allow: overwrite.allow,
                    deny: overwrite.deny,
                })),
            })),
            afk_channel_id: mapChannel(guild.afk_channel_id),
            system_channel_id: mapChannel(guild.system_channel_id),
            system_channel_flags: guild.system_channel_flags,
        };
    }
    toJSON() {
        return {
            code: this.code,
            name: this.name,
            description: this.description ?? null,
            usage_count: this.usage_count ?? 0,
            creator_id: this.creator_id,
            creator: this.creator?.toPublicUser(),
            created_at: this.created_at,
            updated_at: this.updated_at,
            source_guild_id: this.source_guild_id,
            serialized_source_guild: this.serialized_source_guild,
            is_dirty: null,
        };
    }
};
exports.Template = Template;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ unique: true }),
    tslib_1.__metadata("design:type", String)
], Template.prototype, "code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Template.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Template.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Template.prototype, "usage_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Template.prototype, "creator_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "creator_id", foreignKeyConstraintName: "FK_template_creator_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    tslib_1.__metadata("design:type", User_1.User)
], Template.prototype, "creator", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], Template.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], Template.prototype, "updated_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Template.prototype, "source_guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "source_guild_id", foreignKeyConstraintName: "FK_template_source_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Template.prototype, "source_guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Template.prototype, "serialized_source_guild", void 0);
exports.Template = Template = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "templates",
    })
], Template);
//# sourceMappingURL=Template.js.map