"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildScheduledEventUser = exports.GuildScheduledEvent = exports.GuildScheduledEventEntityType = exports.GuildScheduledEventStatus = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
var GuildScheduledEventStatus;
(function (GuildScheduledEventStatus) {
    GuildScheduledEventStatus[GuildScheduledEventStatus["SCHEDULED"] = 1] = "SCHEDULED";
    GuildScheduledEventStatus[GuildScheduledEventStatus["ACTIVE"] = 2] = "ACTIVE";
    GuildScheduledEventStatus[GuildScheduledEventStatus["COMPLETED"] = 3] = "COMPLETED";
    GuildScheduledEventStatus[GuildScheduledEventStatus["CANCELED"] = 4] = "CANCELED";
})(GuildScheduledEventStatus || (exports.GuildScheduledEventStatus = GuildScheduledEventStatus = {}));
var GuildScheduledEventEntityType;
(function (GuildScheduledEventEntityType) {
    GuildScheduledEventEntityType[GuildScheduledEventEntityType["STAGE_INSTANCE"] = 1] = "STAGE_INSTANCE";
    GuildScheduledEventEntityType[GuildScheduledEventEntityType["VOICE"] = 2] = "VOICE";
    GuildScheduledEventEntityType[GuildScheduledEventEntityType["EXTERNAL"] = 3] = "EXTERNAL";
})(GuildScheduledEventEntityType || (exports.GuildScheduledEventEntityType = GuildScheduledEventEntityType = {}));
let GuildScheduledEvent = class GuildScheduledEvent extends BaseClass_1.BaseClass {
    guild_id;
    guild;
    channel_id;
    creator_id;
    creator;
    name;
    description;
    scheduled_start_time;
    scheduled_end_time;
    privacy_level;
    status;
    entity_type;
    entity_id;
    entity_metadata;
    image;
    recurrence_rule;
    exceptions;
    auto_start;
    toJSON(userCount) {
        return {
            id: this.id,
            guild_id: this.guild_id,
            channel_id: this.channel_id ?? null,
            creator_id: this.creator_id ?? null,
            ...(this.creator ? { creator: this.creator.toPublicUser() } : {}),
            name: this.name,
            description: this.description ?? null,
            scheduled_start_time: new Date(this.scheduled_start_time).toISOString(),
            scheduled_end_time: this.scheduled_end_time ? new Date(this.scheduled_end_time).toISOString() : null,
            auto_start: this.auto_start,
            privacy_level: this.privacy_level,
            status: this.status,
            entity_type: this.entity_type,
            entity_id: this.entity_id ?? null,
            entity_metadata: this.entity_metadata ?? null,
            sku_ids: [],
            image: this.image ?? null,
            recurrence_rule: this.recurrence_rule ?? null,
            guild_scheduled_event_exceptions: this.exceptions ?? [],
            ...(userCount !== undefined ? { user_count: userCount } : {}),
        };
    }
};
exports.GuildScheduledEvent = GuildScheduledEvent;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_guild_scheduled_events_guild_id"),
    tslib_1.__metadata("design:type", String)
], GuildScheduledEvent.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_guild_scheduled_event_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], GuildScheduledEvent.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "creator_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "creator_id",
        foreignKeyConstraintName: "FK_guild_scheduled_event_creator_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", User_1.User)
], GuildScheduledEvent.prototype, "creator", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], GuildScheduledEvent.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], GuildScheduledEvent.prototype, "scheduled_start_time", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "scheduled_end_time", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 2 }),
    tslib_1.__metadata("design:type", Number)
], GuildScheduledEvent.prototype, "privacy_level", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: GuildScheduledEventStatus.SCHEDULED }),
    tslib_1.__metadata("design:type", Number)
], GuildScheduledEvent.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], GuildScheduledEvent.prototype, "entity_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "entity_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "entity_metadata", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "image", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEvent.prototype, "recurrence_rule", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], GuildScheduledEvent.prototype, "exceptions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], GuildScheduledEvent.prototype, "auto_start", void 0);
exports.GuildScheduledEvent = GuildScheduledEvent = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "guild_scheduled_events" })
], GuildScheduledEvent);
let GuildScheduledEventUser = class GuildScheduledEventUser extends BaseClass_1.BaseClass {
    guild_scheduled_event_id;
    event;
    user_id;
    user;
    guild_id;
    guild_scheduled_event_exception_id;
    response;
    toJSON() {
        return {
            guild_scheduled_event_id: this.guild_scheduled_event_id,
            guild_scheduled_event_exception_id: this.guild_scheduled_event_exception_id ?? null,
            user_id: this.user_id,
            response: this.response,
        };
    }
};
exports.GuildScheduledEventUser = GuildScheduledEventUser;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], GuildScheduledEventUser.prototype, "guild_scheduled_event_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "guild_scheduled_event_id",
        foreignKeyConstraintName: "FK_guild_scheduled_event_user_event_id",
    }),
    (0, typeorm_1.ManyToOne)(() => GuildScheduledEvent, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", GuildScheduledEvent)
], GuildScheduledEventUser.prototype, "event", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_guild_scheduled_event_users_user_id"),
    tslib_1.__metadata("design:type", String)
], GuildScheduledEventUser.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "user_id",
        foreignKeyConstraintName: "FK_guild_scheduled_event_user_user_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], GuildScheduledEventUser.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], GuildScheduledEventUser.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], GuildScheduledEventUser.prototype, "guild_scheduled_event_exception_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 1 }),
    tslib_1.__metadata("design:type", Number)
], GuildScheduledEventUser.prototype, "response", void 0);
exports.GuildScheduledEventUser = GuildScheduledEventUser = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "guild_scheduled_event_users" }),
    (0, typeorm_1.Index)("IDX_guild_scheduled_event_users_event_user", ["guild_scheduled_event_id", "user_id"])
], GuildScheduledEventUser);
//# sourceMappingURL=GuildScheduledEvent.js.map