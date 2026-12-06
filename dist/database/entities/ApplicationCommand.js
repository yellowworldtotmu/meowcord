"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationCommand = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const ApplicationCommandSchema_1 = require("@spacebar/schemas/api/bots/ApplicationCommandSchema");
let ApplicationCommand = class ApplicationCommand extends BaseClass_1.BaseClass {
    type;
    application_id;
    guild_id;
    name;
    name_localizations;
    description;
    description_localizations;
    options;
    default_member_permissions;
    /*
     * @deprecated
     */
    dm_permission;
    permissions;
    nsfw;
    integration_types;
    global_popularity_rank;
    contexts;
    version; // Is this really a snowflake though? "An autoincrementing version identifier updated during substantial record changes"
    handler;
};
exports.ApplicationCommand = ApplicationCommand;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: ApplicationCommandSchema_1.ApplicationCommandType.CHAT_INPUT }),
    tslib_1.__metadata("design:type", Number)
], ApplicationCommand.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommand.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommand.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ApplicationCommand.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ApplicationCommand.prototype, "name_localizations", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ApplicationCommand.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ApplicationCommand.prototype, "description_localizations", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], ApplicationCommand.prototype, "options", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: String }),
    tslib_1.__metadata("design:type", Object)
], ApplicationCommand.prototype, "default_member_permissions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: true }),
    tslib_1.__metadata("design:type", Boolean)
], ApplicationCommand.prototype, "dm_permission", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ApplicationCommand.prototype, "permissions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], ApplicationCommand.prototype, "nsfw", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], ApplicationCommand.prototype, "integration_types", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], ApplicationCommand.prototype, "global_popularity_rank", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], ApplicationCommand.prototype, "contexts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", default: 0n }),
    tslib_1.__metadata("design:type", String)
], ApplicationCommand.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], ApplicationCommand.prototype, "handler", void 0);
exports.ApplicationCommand = ApplicationCommand = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "application_commands",
    })
], ApplicationCommand);
//# sourceMappingURL=ApplicationCommand.js.map