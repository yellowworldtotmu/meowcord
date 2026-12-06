"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Application = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Team_1 = require("./Team");
const User_1 = require("./User");
const Guild_1 = require("./Guild");
const Emoji_1 = require("./Emoji");
let Application = class Application extends BaseClass_1.BaseClass {
    name;
    icon;
    description;
    summary = "";
    type; // TODO: this type is bad
    hook = true;
    bot_public = true;
    bot_require_code_grant = false;
    verify_key;
    interactions_private_key;
    client_secret_hash;
    owner;
    owner_id;
    // TODO: enum this? https://discord.com/developers/docs/resources/application#application-object-application-flags
    flags = 0;
    redirect_uris = [];
    rpc_application_state = 0;
    store_application_state = 1;
    verification_state = 1;
    interactions_endpoint_url;
    integration_public = true;
    integration_require_code_grant = false;
    discoverability_state = 1;
    discovery_eligibility_flags = 2240;
    bot;
    tags;
    cover_image; // the application's default rich presence invite cover image hash
    install_params;
    integration_types_config;
    terms_of_service_url;
    privacy_policy_url;
    guild_id;
    guild; // guild to which the app is linked, e.g. a developer support server
    custom_install_url;
    assets;
    widget_config;
    // lets people who aren't the owner put the widget on their profile
    widget_public = false;
    //just for us
    //@Column({ type: "varchar", array: true, nullable: true })
    //rpc_origins?: string[];
    //@Column({ nullable: true })
    //primary_sku_id?: string; // if this application is a game sold, this field will be the id of the "Game SKU" that is created,
    //@Column({ nullable: true })
    //slug?: string; // if this application is a game sold, this field will be the URL slug that links to the store page
    team;
    emojis;
};
exports.Application = Application;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "icon", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "summary", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Application.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "hook", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "bot_public", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "bot_require_code_grant", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "verify_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true, select: false }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "interactions_private_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], Application.prototype, "client_secret_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "owner_id", foreignKeyConstraintName: "FK_application_owner_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], Application.prototype, "owner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "owner_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true, array: true }),
    tslib_1.__metadata("design:type", Array)
], Application.prototype, "redirect_uris", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "rpc_application_state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "store_application_state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "verification_state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "interactions_endpoint_url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "integration_public", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "integration_require_code_grant", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "discoverability_state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Application.prototype, "discovery_eligibility_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "bot_user_id", foreignKeyConstraintName: "FK_application_bot_user_id" }),
    (0, typeorm_1.OneToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], Application.prototype, "bot", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", array: true, nullable: true }),
    tslib_1.__metadata("design:type", Array)
], Application.prototype, "tags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "cover_image", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Application.prototype, "install_params", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Application.prototype, "integration_types_config", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "terms_of_service_url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "privacy_policy_url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_application_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Application.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Application.prototype, "custom_install_url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], Application.prototype, "assets", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], Application.prototype, "widget_config", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Application.prototype, "widget_public", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "team_id", foreignKeyConstraintName: "FK_application_team_id" }),
    (0, typeorm_1.ManyToOne)(() => Team_1.Team, {
        onDelete: "CASCADE",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Team_1.Team)
], Application.prototype, "team", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "emoji_ids" }),
    (0, typeorm_1.OneToMany)(() => Emoji_1.Emoji, (emoji) => emoji.application, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Application.prototype, "emojis", void 0);
exports.Application = Application = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "applications",
    })
], Application);
//# sourceMappingURL=Application.js.map