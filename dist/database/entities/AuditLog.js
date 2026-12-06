"use strict";
var AuditLog_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLog = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Snowflake_1 = require("@spacebar/util/util/Snowflake");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
let AuditLog = class AuditLog extends BaseClass_1.BaseClass {
    static { AuditLog_1 = this; }
    guild_id;
    target_id;
    user_id;
    user;
    action_type;
    options;
    changes;
    reason;
    static channelKeys = [
        "name",
        "type",
        "topic",
        "nsfw",
        "rate_limit_per_user",
        "bitrate",
        "user_limit",
        "rtc_region",
        "video_quality_mode",
        "default_auto_archive_duration",
        "default_thread_rate_limit_per_user",
        "permission_overwrites",
        "flags",
        "icon",
    ];
    static threadKeys = ["name", "type", "archived", "locked", "auto_archive_duration", "invitable", "rate_limit_per_user", "flags", "applied_tags"];
    static diff(before, after, keys) {
        const old = before;
        const now = after;
        return keys
            .filter((key) => JSON.stringify(old[key] ?? null) !== JSON.stringify(now[key] ?? null))
            .map((key) => ({
            key,
            old_value: old[key] ?? undefined,
            new_value: now[key] ?? undefined,
        }));
    }
    static decodeReason(reason) {
        try {
            return decodeURIComponent(reason);
        }
        catch {
            return reason;
        }
    }
    static entry(entry) {
        const reason = Array.isArray(entry.reason) ? entry.reason[0] : entry.reason;
        return AuditLog_1.create({
            guild_id: entry.guild_id,
            user_id: entry.user_id,
            action_type: entry.action_type,
            target_id: entry.target_id ?? undefined,
            changes: entry.changes ?? [],
            options: entry.options,
            reason: reason ? AuditLog_1.decodeReason(reason).slice(0, 512) : undefined,
        });
    }
    static async log(entry) {
        return AuditLog_1.entry(entry)
            .save()
            .catch((e) => console.error("[AuditLog] failed to write entry", e));
    }
    static async logMany(entries) {
        if (!entries.length)
            return;
        await AuditLog_1.insert(entries.map((entry) => AuditLog_1.entry(entry))).catch((e) => console.error("[AuditLog] failed to write entries", e));
    }
    static async logMessageDelete(guild_id, user_id, author_id, channel_id, reason) {
        const previous = await AuditLog_1.findOne({
            where: { guild_id, user_id },
            order: { id: "DESC" },
        });
        if (previous?.action_type === schemas_1.AuditLogEvents.MESSAGE_DELETE &&
            previous.target_id === author_id &&
            previous.options?.channel_id === channel_id &&
            Date.now() - Snowflake_1.Snowflake.deconstruct(previous.id).timestamp < 5 * 60 * 1000) {
            previous.options = {
                ...previous.options,
                count: `${Number(previous.options.count ?? 1) + 1}`,
            };
            return previous.save().catch((e) => console.error("[AuditLog] failed to write entry", e));
        }
        return AuditLog_1.log({
            guild_id,
            user_id,
            action_type: schemas_1.AuditLogEvents.MESSAGE_DELETE,
            target_id: author_id,
            options: { channel_id, count: "1" },
            reason,
        });
    }
    toAuditLogEntry() {
        return {
            id: this.id,
            action_type: this.action_type,
            reason: this.reason,
            user_id: this.user_id,
            target_id: this.target_id,
            options: this.options,
            changes: this.changes,
        };
    }
};
exports.AuditLog = AuditLog;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_audit_log_guild_id"),
    tslib_1.__metadata("design:type", String)
], AuditLog.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", nullable: true }),
    tslib_1.__metadata("design:type", String)
], AuditLog.prototype, "target_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], AuditLog.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_audit_log_source_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, (user) => user.id),
    tslib_1.__metadata("design:type", User_1.User)
], AuditLog.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], AuditLog.prototype, "action_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AuditLog.prototype, "options", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], AuditLog.prototype, "changes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], AuditLog.prototype, "reason", void 0);
exports.AuditLog = AuditLog = AuditLog_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "audit_logs",
    })
], AuditLog);
//# sourceMappingURL=AuditLog.js.map