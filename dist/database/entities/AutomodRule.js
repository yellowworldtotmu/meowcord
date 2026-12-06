"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodRule = void 0;
const tslib_1 = require("tslib");
const BaseClass_1 = require("./BaseClass");
const typeorm_1 = require("typeorm");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
let AutomodRule = class AutomodRule extends BaseClass_1.BaseClass {
    creator_id;
    creator;
    enabled;
    event_type;
    exempt_channels;
    exempt_roles;
    guild_id;
    name;
    position;
    trigger_type;
    trigger_metadata;
    actions;
    toJSON() {
        return {
            id: this.id,
            guild_id: this.guild_id,
            name: this.name,
            creator_id: this.creator_id ?? null,
            event_type: this.event_type,
            trigger_type: this.trigger_type,
            trigger_metadata: this.trigger_metadata ?? {},
            actions: this.actions,
            enabled: this.enabled,
            exempt_roles: this.exempt_roles ?? [],
            exempt_channels: this.exempt_channels ?? [],
            position: this.position,
        };
    }
};
exports.AutomodRule = AutomodRule;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodRule.prototype, "creator_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "creator_id", foreignKeyConstraintName: "FK_automod_rule_creator_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], AutomodRule.prototype, "creator", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], AutomodRule.prototype, "enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], AutomodRule.prototype, "event_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true }),
    tslib_1.__metadata("design:type", Array)
], AutomodRule.prototype, "exempt_channels", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true }),
    tslib_1.__metadata("design:type", Array)
], AutomodRule.prototype, "exempt_roles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_automod_rules_guild_id"),
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], AutomodRule.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], AutomodRule.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], AutomodRule.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], AutomodRule.prototype, "trigger_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({
        type: "jsonb",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Object)
], AutomodRule.prototype, "trigger_metadata", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({
        type: "jsonb",
    }),
    tslib_1.__metadata("design:type", Array)
], AutomodRule.prototype, "actions", void 0);
exports.AutomodRule = AutomodRule = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "automod_rules",
    })
], AutomodRule);
//# sourceMappingURL=AutomodRule.js.map