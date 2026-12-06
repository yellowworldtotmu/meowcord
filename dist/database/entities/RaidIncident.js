"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RaidIncident = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let RaidIncident = class RaidIncident extends BaseClass_1.BaseClass {
    guild_id;
    kind;
    started_at = new Date();
    last_event_at = new Date();
    ended_at;
    ended_by;
    user_ids = [];
    event_count = 0;
    deleted_messages = 0;
    invite_code;
    details = {};
    actions = [];
};
exports.RaidIncident = RaidIncident;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], RaidIncident.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], RaidIncident.prototype, "kind", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], RaidIncident.prototype, "started_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], RaidIncident.prototype, "last_event_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], RaidIncident.prototype, "ended_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], RaidIncident.prototype, "ended_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], RaidIncident.prototype, "user_ids", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], RaidIncident.prototype, "event_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], RaidIncident.prototype, "deleted_messages", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], RaidIncident.prototype, "invite_code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], RaidIncident.prototype, "details", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], RaidIncident.prototype, "actions", void 0);
exports.RaidIncident = RaidIncident = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "raid_incidents",
    }),
    (0, typeorm_1.Index)("IDX_raid_incidents_last_event_at", ["last_event_at"]),
    (0, typeorm_1.Index)("IDX_raid_incidents_guild_kind", ["guild_id", "kind"])
], RaidIncident);
//# sourceMappingURL=RaidIncident.js.map