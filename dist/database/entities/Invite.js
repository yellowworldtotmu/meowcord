"use strict";
var Invite_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Invite = exports.PublicInviteRelation = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const Guild_1 = require("./Guild");
const Member_1 = require("./Member");
const User_1 = require("./User");
const Invite_2 = require("@spacebar/schemas/api/guilds/Invite");
const Recipient_1 = require("./Recipient");
const util_1 = require("@spacebar/util/util");
exports.PublicInviteRelation = ["inviter", "guild", "channel"];
let Invite = Invite_1 = class Invite extends BaseClass_1.BaseClassWithoutId {
    code;
    temporary;
    uses;
    max_uses;
    max_age;
    created_at;
    expires_at;
    guild_id;
    guild;
    channel_id;
    channel;
    inviter_id;
    inviter;
    target_user_id;
    target_user; // could be used for "User specific invites" https://github.com/spacebarchat/server/issues/326
    target_user_type;
    vanity_url;
    flags;
    isExpired() {
        if (this.max_age !== 0 && this.expires_at && this.expires_at < new Date())
            return true;
        if (this.max_uses !== 0 && this.uses >= this.max_uses)
            return true;
        return false;
    }
    async loadGroupRecipients() {
        if (this.guild_id || !this.channel)
            return this;
        this.channel.recipients = await Recipient_1.Recipient.find({
            where: { channel_id: this.channel_id },
            relations: { user: true },
        });
        return this;
    }
    isFriendInvite() {
        return !this.guild_id && !this.channel_id && !!this.inviter_id;
    }
    toPublicJSON() {
        if (this.isFriendInvite())
            return {
                code: this.code,
                type: Invite_2.InviteType.FRIEND,
                channel: null,
                inviter: this.inviter?.toPartialUser(),
                flags: this.flags,
                expires_at: this.expires_at ? new Date(this.expires_at).toISOString() : null,
            };
        if (!this.guild_id)
            return {
                code: this.code,
                type: Invite_2.InviteType.GROUP_DM,
                channel: {
                    id: this.channel.id,
                    type: this.channel.type,
                    name: this.channel.name ?? null,
                    icon: this.channel.icon ?? null,
                    recipients: this.channel.recipients
                        ?.filter((r) => r.user)
                        .map((r) => ({
                        id: r.user.id,
                        username: r.user.username,
                        global_name: r.user.global_name ?? null,
                        avatar: r.user.avatar ?? null,
                    })),
                },
                inviter: this.inviter?.toPartialUser(),
                flags: this.flags,
                expires_at: this.expires_at ? new Date(this.expires_at).toISOString() : null,
                approximate_member_count: this.channel.recipients?.length,
            };
        return {
            code: this.code,
            type: Invite_2.InviteType.GUILD, // TODO: support other invite types
            channel: this.channel.toJSON(),
            guild_id: this.guild_id,
            guild: this.guild.toInviteGuild(),
            profile: this.guild.toGuildProfile(),
            inviter: this.inviter?.toPartialUser(),
            flags: this.flags,
            expires_at: this.expires_at ? new Date(this.expires_at).toISOString() : null,
            approximate_member_count: this.guild.member_count,
            approximate_presence_count: this.guild.presence_count,
            is_nickname_changeable: true, // TODO
            new_member: true, // TODO
            roles: [], // TODO
            show_verification_form: false, // TODO
            target_type: undefined, // TODO
            target_user: undefined, // TODO
            target_users_job_status: undefined, // TODO
        };
    }
    toMetadataJSON() {
        return {
            ...this.toPublicJSON(),
            uses: this.uses,
            max_uses: this.max_uses,
            max_age: this.max_age,
            temporary: this.temporary,
            created_at: new Date(this.created_at).toISOString(),
        };
    }
    static async resolveCode(code) {
        const lower = code.toLowerCase();
        if (lower === code || (await Invite_1.exists({ where: { code } })))
            return code;
        return (await Invite_1.exists({ where: { code: lower, vanity_url: true } })) ? lower : code;
    }
    static async joinGuild(user_id, code) {
        const invite = await Invite_1.findOneOrFail({ where: { code } });
        if (invite.isExpired()) {
            await Invite_1.delete({ code });
            throw util_1.DiscordApiErrors.UNKNOWN_INVITE;
        }
        if (await Member_1.Member.exists({ where: { id: user_id, guild_id: invite.guild_id } }))
            return { invite, new_member: false };
        await Member_1.Member.addToGuild(user_id, invite.guild_id, false, {
            source_invite_code: invite.code,
            join_source_type: invite.vanity_url ? 6 : 5,
            inviter_id: invite.inviter_id ?? null,
            ...(invite.flags & 8 && { pending: false }),
        });
        if (invite.uses++ >= invite.max_uses && invite.max_uses !== 0)
            await Invite_1.delete({ code });
        else
            await invite.save();
        return { invite, new_member: true };
    }
};
exports.Invite = Invite;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Invite.prototype, "temporary", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Invite.prototype, "uses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Invite.prototype, "max_uses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Invite.prototype, "max_age", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], Invite.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Date)
], Invite.prototype, "expires_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_invites_guild_id"),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_invite_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, (guild) => guild.invites, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Invite.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_invites_channel_id"),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_invite_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Invite.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "inviter_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "inviter_id", foreignKeyConstraintName: "FK_invite_inviter_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Invite.prototype, "inviter", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "target_user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "target_user_id", foreignKeyConstraintName: "FK_invite_target_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", String)
], Invite.prototype, "target_user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Invite.prototype, "target_user_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Invite.prototype, "vanity_url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Invite.prototype, "flags", void 0);
exports.Invite = Invite = Invite_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "invites",
    })
], Invite);
//# sourceMappingURL=Invite.js.map