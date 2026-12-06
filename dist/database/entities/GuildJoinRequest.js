"use strict";
var GuildJoinRequest_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildJoinRequest = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const Snowflake_1 = require("@spacebar/util/util/Snowflake");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
let GuildJoinRequest = GuildJoinRequest_1 = class GuildJoinRequest extends BaseClass_1.BaseClass {
    guild_id;
    guild;
    user_id;
    user;
    application_status = "STARTED";
    form_responses = [];
    created_at;
    actioned_at;
    actioned_by_id;
    actioned_by;
    rejection_reason;
    last_seen;
    interview_channel_id;
    static activeForUser(user_id) {
        return GuildJoinRequest_1.find({
            where: [
                { user_id, application_status: (0, typeorm_1.In)(["STARTED", "SUBMITTED", "REJECTED"]) },
                { user_id, application_status: "APPROVED", last_seen: (0, typeorm_1.IsNull)() },
            ],
            order: { created_at: "DESC" },
        });
    }
    toJSON(scope = "self") {
        const actioned = this.actioned_at ? new Date(this.actioned_at) : null;
        const reviewed_at = actioned?.toISOString() ?? null;
        const full = scope === "moderator";
        return {
            id: this.id,
            join_request_id: this.id,
            created_at: new Date(this.created_at).toISOString(),
            application_status: this.application_status,
            guild_id: this.guild_id,
            user_id: this.user_id,
            last_seen: this.last_seen ? new Date(this.last_seen).toISOString() : null,
            rejection_reason: this.rejection_reason ?? null,
            interview_channel_id: this.interview_channel_id ?? null,
            actioned_at: actioned ? ((BigInt(actioned.getTime()) - BigInt(Snowflake_1.Snowflake.EPOCH)) << 22n).toString() : null,
            form_responses: this.form_responses,
            ...(full && {
                reviewed_at,
                actioned_by_user: this.actioned_by?.toPublicUser() ?? null,
            }),
            ...(this.user && { user: this.user.toPublicUser() }),
        };
    }
};
exports.GuildJoinRequest = GuildJoinRequest;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], GuildJoinRequest.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_guild_join_requests_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], GuildJoinRequest.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], GuildJoinRequest.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_guild_join_requests_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], GuildJoinRequest.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: "STARTED" }),
    tslib_1.__metadata("design:type", String)
], GuildJoinRequest.prototype, "application_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], GuildJoinRequest.prototype, "form_responses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], GuildJoinRequest.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "actioned_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "actioned_by_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "actioned_by_id",
        foreignKeyConstraintName: "FK_guild_join_requests_actioned_by_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "actioned_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "rejection_reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "last_seen", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildJoinRequest.prototype, "interview_channel_id", void 0);
exports.GuildJoinRequest = GuildJoinRequest = GuildJoinRequest_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "guild_join_requests",
    }),
    (0, typeorm_1.Index)("IDX_guild_join_requests_guild_user", ["guild_id", "user_id"], { unique: true }),
    (0, typeorm_1.Index)("IDX_guild_join_requests_guild_status", ["guild_id", "application_status"]),
    (0, typeorm_1.Index)("IDX_guild_join_requests_user_id", ["user_id"])
], GuildJoinRequest);
//# sourceMappingURL=GuildJoinRequest.js.map