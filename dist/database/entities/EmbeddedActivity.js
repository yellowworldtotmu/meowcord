"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityInstanceParticipant = exports.ActivityInstance = exports.EmbeddedActivity = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Application_1 = require("./Application");
const Channel_1 = require("./Channel");
const User_1 = require("./User");
let EmbeddedActivity = class EmbeddedActivity extends BaseClass_1.BaseClassWithoutId {
    application_id;
    application;
    builtin;
    url_mappings;
    config;
    assets;
    shelf_rank;
    on_shelf;
};
exports.EmbeddedActivity = EmbeddedActivity;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], EmbeddedActivity.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_embedded_activity_application_id",
    }),
    (0, typeorm_1.OneToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], EmbeddedActivity.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true, unique: true }),
    tslib_1.__metadata("design:type", Object)
], EmbeddedActivity.prototype, "builtin", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], EmbeddedActivity.prototype, "url_mappings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], EmbeddedActivity.prototype, "config", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], EmbeddedActivity.prototype, "assets", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], EmbeddedActivity.prototype, "shelf_rank", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: true }),
    tslib_1.__metadata("design:type", Boolean)
], EmbeddedActivity.prototype, "on_shelf", void 0);
exports.EmbeddedActivity = EmbeddedActivity = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "embedded_activities" })
], EmbeddedActivity);
let ActivityInstance = class ActivityInstance extends BaseClass_1.BaseClass {
    application_id;
    application;
    channel_id;
    channel;
    guild_id;
    created_at;
    participants;
};
exports.ActivityInstance = ActivityInstance;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ActivityInstance.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_activity_instance_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], ActivityInstance.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_activity_instances_channel_id"),
    tslib_1.__metadata("design:type", String)
], ActivityInstance.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_activity_instance_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], ActivityInstance.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    (0, typeorm_1.Index)("IDX_activity_instances_guild_id"),
    tslib_1.__metadata("design:type", Object)
], ActivityInstance.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], ActivityInstance.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => ActivityInstanceParticipant, (participant) => participant.instance),
    tslib_1.__metadata("design:type", Array)
], ActivityInstance.prototype, "participants", void 0);
exports.ActivityInstance = ActivityInstance = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "activity_instances" }),
    (0, typeorm_1.Unique)("UQ_activity_instance_application_channel", ["application_id", "channel_id"])
], ActivityInstance);
let ActivityInstanceParticipant = class ActivityInstanceParticipant extends BaseClass_1.BaseClassWithoutId {
    instance_id;
    instance;
    user_id;
    user;
    session_id;
    nonce;
    joined_at;
};
exports.ActivityInstanceParticipant = ActivityInstanceParticipant;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ActivityInstanceParticipant.prototype, "instance_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "instance_id",
        foreignKeyConstraintName: "FK_activity_instance_participant_instance_id",
    }),
    (0, typeorm_1.ManyToOne)(() => ActivityInstance, (instance) => instance.participants, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", ActivityInstance)
], ActivityInstanceParticipant.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_activity_instance_participants_user_id"),
    tslib_1.__metadata("design:type", String)
], ActivityInstanceParticipant.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "user_id",
        foreignKeyConstraintName: "FK_activity_instance_participant_user_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], ActivityInstanceParticipant.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ActivityInstanceParticipant.prototype, "session_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], ActivityInstanceParticipant.prototype, "nonce", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], ActivityInstanceParticipant.prototype, "joined_at", void 0);
exports.ActivityInstanceParticipant = ActivityInstanceParticipant = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "activity_instance_participants" })
], ActivityInstanceParticipant);
//# sourceMappingURL=EmbeddedActivity.js.map