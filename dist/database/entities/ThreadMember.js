"use strict";
var ThreadMember_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThreadMember = exports.ThreadMemberFlags = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util/util");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const HTTPError_1 = require("lambert-server/HTTPError");
const Member_1 = require("./Member");
var ThreadMemberFlags;
(function (ThreadMemberFlags) {
    ThreadMemberFlags[ThreadMemberFlags["NONE"] = 0] = "NONE";
    ThreadMemberFlags[ThreadMemberFlags["HAS_INTERACTED"] = 1] = "HAS_INTERACTED";
    ThreadMemberFlags[ThreadMemberFlags["ALL_MESSAGES"] = 2] = "ALL_MESSAGES";
    ThreadMemberFlags[ThreadMemberFlags["ONLY_MENTIONS"] = 4] = "ONLY_MENTIONS";
    ThreadMemberFlags[ThreadMemberFlags["NO_MESSAGES"] = 8] = "NO_MESSAGES";
})(ThreadMemberFlags || (exports.ThreadMemberFlags = ThreadMemberFlags = {}));
let ThreadMember = ThreadMember_1 = class ThreadMember extends BaseClass_1.BaseClassWithoutId {
    index;
    id;
    channel;
    member_idx;
    member;
    user_id;
    join_timestamp;
    muted;
    mute_config;
    flags;
    toJSON() {
        return {
            id: this.id,
            user_id: this.user_id ?? this.member?.id,
            join_timestamp: new Date(this.join_timestamp).toISOString(),
            flags: this.flags,
            muted: this.muted,
            mute_config: this.mute_config ?? null,
            ...(this.member?.user ? { member: this.member.toPublicMember() } : {}),
        };
    }
    static async IsInThreadOrFail(user_id, thread_id) {
        if (await ThreadMember_1.existsBy({ id: thread_id, user_id }))
            return true;
        throw new HTTPError_1.HTTPError("You are not member of this thread", 403);
    }
    static async join(thread, user_id, flags = ThreadMemberFlags.HAS_INTERACTED) {
        const existing = await ThreadMember_1.findOne({ where: { id: thread.id, user_id } });
        if (existing)
            return { member: existing, added: false };
        const guildMember = await Member_1.Member.findOneOrFail({
            where: { id: user_id, guild_id: thread.guild_id },
            select: { index: true, id: true },
        });
        const member = ThreadMember_1.create({
            id: thread.id,
            user_id,
            member_idx: guildMember.index,
            join_timestamp: new Date(),
            muted: false,
            flags,
        });
        await member.save();
        await Channel_1.Channel.getRepository().increment({ id: thread.id }, "member_count", 1);
        thread.member_count = (thread.member_count ?? 0) + 1;
        const data = {
            id: thread.id,
            guild_id: thread.guild_id,
            member_count: Math.min(thread.member_count, 50),
            added_members: [member.toJSON()],
        };
        await (0, util_1.emitEvent)({
            event: "THREAD_CREATE",
            data: { ...thread.toJSON(), member: member.toJSON(), newly_created: false },
            user_id,
        });
        const transaction_id = util_1.Snowflake.generate();
        await Promise.all([
            (0, util_1.emitEvent)({
                event: "THREAD_MEMBERS_UPDATE",
                data,
                channel_id: thread.id,
                transaction_id,
            }),
            (0, util_1.emitEvent)({
                event: "THREAD_MEMBERS_UPDATE",
                data,
                user_id,
                transaction_id,
            }),
        ]);
        return { member, added: true };
    }
    static async leave(thread, user_id) {
        const existing = await ThreadMember_1.findOne({ where: { id: thread.id, user_id } });
        if (!existing)
            return false;
        await existing.remove();
        if ((thread.member_count ?? 0) > 0) {
            await Channel_1.Channel.getRepository().decrement({ id: thread.id }, "member_count", 1);
            thread.member_count = (thread.member_count ?? 1) - 1;
        }
        const data = {
            id: thread.id,
            guild_id: thread.guild_id,
            member_count: Math.min(thread.member_count ?? 0, 50),
            removed_member_ids: [user_id],
        };
        const transaction_id = util_1.Snowflake.generate();
        await Promise.all([
            (0, util_1.emitEvent)({
                event: "THREAD_MEMBERS_UPDATE",
                data,
                channel_id: thread.id,
                transaction_id,
            }),
            (0, util_1.emitEvent)({
                event: "THREAD_MEMBERS_UPDATE",
                data,
                user_id,
                transaction_id,
            }),
        ]);
        if (thread.isPrivateThread())
            await (0, util_1.emitEvent)({
                event: "THREAD_DELETE",
                data: {
                    id: thread.id,
                    guild_id: thread.guild_id,
                    parent_id: thread.parent_id,
                    type: thread.type,
                },
                user_id,
            });
        return true;
    }
};
exports.ThreadMember = ThreadMember;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    tslib_1.__metadata("design:type", String)
], ThreadMember.prototype, "index", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ThreadMember.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "id", foreignKeyConstraintName: "FK_thread_member_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], ThreadMember.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)("IDX_thread_members_member_idx"),
    tslib_1.__metadata("design:type", String)
], ThreadMember.prototype, "member_idx", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "member_idx", foreignKeyConstraintName: "FK_thread_member_member_id" }),
    (0, typeorm_1.ManyToOne)(() => Member_1.Member, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Member_1.Member)
], ThreadMember.prototype, "member", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    (0, typeorm_1.Index)("IDX_thread_members_user_id"),
    tslib_1.__metadata("design:type", String)
], ThreadMember.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], ThreadMember.prototype, "join_timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], ThreadMember.prototype, "muted", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ThreadMember.prototype, "mute_config", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], ThreadMember.prototype, "flags", void 0);
exports.ThreadMember = ThreadMember = ThreadMember_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)("thread_members"),
    (0, typeorm_1.Index)(["id", "member_idx"], { unique: true })
], ThreadMember);
//# sourceMappingURL=ThreadMember.js.map