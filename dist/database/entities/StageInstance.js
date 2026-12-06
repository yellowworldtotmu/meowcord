"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StageInstance = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const Guild_1 = require("./Guild");
let StageInstance = class StageInstance extends BaseClass_1.BaseClass {
    guild_id;
    guild;
    channel_id;
    channel;
    topic;
    privacy_level;
    guild_scheduled_event_id;
    toJSON() {
        return {
            id: this.id,
            guild_id: this.guild_id,
            channel_id: this.channel_id,
            topic: this.topic,
            privacy_level: this.privacy_level,
            discoverable_disabled: true,
            guild_scheduled_event_id: this.guild_scheduled_event_id ?? null,
            invite_code: null,
        };
    }
};
exports.StageInstance = StageInstance;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_stage_instances_guild_id"),
    tslib_1.__metadata("design:type", String)
], StageInstance.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_stage_instance_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], StageInstance.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", unique: true }),
    tslib_1.__metadata("design:type", String)
], StageInstance.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_stage_instance_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], StageInstance.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StageInstance.prototype, "topic", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 2 }),
    tslib_1.__metadata("design:type", Number)
], StageInstance.prototype, "privacy_level", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StageInstance.prototype, "guild_scheduled_event_id", void 0);
exports.StageInstance = StageInstance = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "stage_instances" })
], StageInstance);
//# sourceMappingURL=StageInstance.js.map