"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationCommandPermission = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const Application_1 = require("./Application");
const Guild_1 = require("./Guild");
let ApplicationCommandPermission = class ApplicationCommandPermission extends typeorm_1.BaseEntity {
    id;
    guild_id;
    guild;
    application_id;
    application;
    permissions;
    toJSON() {
        return {
            id: this.id,
            application_id: this.application_id,
            guild_id: this.guild_id,
            permissions: this.permissions,
        };
    }
};
exports.ApplicationCommandPermission = ApplicationCommandPermission;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "bigint" }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommandPermission.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "bigint" }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommandPermission.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "guild_id",
        foreignKeyConstraintName: "FK_application_command_permission_guild_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], ApplicationCommandPermission.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommandPermission.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_application_command_permission_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], ApplicationCommandPermission.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], ApplicationCommandPermission.prototype, "permissions", void 0);
exports.ApplicationCommandPermission = ApplicationCommandPermission = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "application_command_permissions",
    })
], ApplicationCommandPermission);
//# sourceMappingURL=ApplicationCommandPermission.js.map