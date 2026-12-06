"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertCanManageCommands = assertCanManageCommands;
exports.serializeCommand = serializeCommand;
exports.emitCommandIndexUpdate = emitCommandIndexUpdate;
exports.buildCommandIndex = buildCommandIndex;
exports.canUseCommand = canUseCommand;
exports.commandPermissionsListRouter = commandPermissionsListRouter;
exports.commandPermissionsRouter = commandPermissionsRouter;
exports.commandListRouter = commandListRouter;
exports.commandRouter = commandRouter;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const FieldCaps_1 = require("@spacebar/api/util/handlers/FieldCaps");
const NAME_PATTERN = /^[-_'\p{L}\p{N}\p{sc=Deva}\p{sc=Thai}]{1,32}$/u;
async function assertCanManageCommands(req) {
    const application = await database_1.Application.findOne({
        where: { id: req.params.application_id },
    });
    if (!application)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id !== application.id && req.user_id !== application.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const guildId = req.params.guild_id;
    if (guildId && !(await database_1.Member.exists({ where: { guild_id: guildId, id: application.id } })))
        throw util_1.DiscordApiErrors.MISSING_ACCESS;
    return application;
}
function serializeCommand(command) {
    const type = command.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT;
    return {
        id: command.id,
        application_id: command.application_id,
        version: String(command.version),
        default_member_permissions: command.default_member_permissions ?? null,
        type,
        name: command.name,
        name_localizations: command.name_localizations ?? null,
        description: command.description,
        description_localizations: command.description_localizations ?? null,
        ...(command.guild_id ? { guild_id: command.guild_id } : { dm_permission: command.dm_permission ?? true }),
        ...(type === schemas_1.ApplicationCommandType.CHAT_INPUT && { options: command.options ?? [] }),
        contexts: command.contexts ?? null,
        integration_types: command.integration_types ?? [0],
        nsfw: command.nsfw ?? false,
        ...(type === schemas_1.ApplicationCommandType.PRIMARY_ENTRY_POINT && { handler: command.handler }),
    };
}
function validate(body, path = "") {
    const type = body.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT;
    const name = body.name?.trim() ?? "";
    const errors = (0, FieldCaps_1.commandLocalizationErrors)(body, path);
    if (!NAME_PATTERN.test(name) && type === schemas_1.ApplicationCommandType.CHAT_INPUT)
        errors[`${path}name`] = {
            code: "APPLICATION_COMMAND_INVALID_NAME",
            message: `Command name is invalid`,
        };
    if (type === schemas_1.ApplicationCommandType.CHAT_INPUT && name !== name.toLowerCase())
        errors[`${path}name`] = {
            code: "APPLICATION_COMMAND_INVALID_NAME",
            message: "Command name is invalid",
        };
    if (name.length < 1 || name.length > 32)
        errors[`${path}name`] = {
            code: "BASE_TYPE_BAD_LENGTH",
            message: "Must be between 1 and 32 in length.",
        };
    const description = body.description?.trim() ?? "";
    if (type === schemas_1.ApplicationCommandType.CHAT_INPUT && (description.length < 1 || description.length > 100))
        errors[`${path}description`] = {
            code: "BASE_TYPE_BAD_LENGTH",
            message: "Must be between 1 and 100 in length.",
        };
    if (type !== schemas_1.ApplicationCommandType.CHAT_INPUT && description)
        errors[`${path}description`] = {
            code: "APPLICATION_COMMAND_INVALID_DESCRIPTION",
            message: "Context menu commands cannot have description",
        };
    if ((body.options?.length ?? 0) > 25)
        errors[`${path}options`] = {
            code: "BASE_TYPE_MAX_LENGTH",
            message: "Must be 25 or fewer in length.",
        };
    if (Object.keys(errors).length)
        throw (0, util_1.FieldErrors)(errors);
    return { type, name, description };
}
function apply(command, body, applicationId, guildId) {
    const { type, name, description } = validate({
        ...serializeIfExisting(command),
        ...body,
    });
    command.assign({
        application_id: applicationId,
        guild_id: guildId,
        type,
        name,
        description,
        name_localizations: body.name_localizations ?? command.name_localizations,
        description_localizations: body.description_localizations ?? command.description_localizations,
        options: type === schemas_1.ApplicationCommandType.CHAT_INPUT ? (body.options ?? command.options ?? []) : [],
        default_member_permissions: body.default_member_permissions !== undefined ? (body.default_member_permissions ?? null) : (command.default_member_permissions ?? null),
        dm_permission: body.dm_permission ?? command.dm_permission ?? true,
        nsfw: body.nsfw ?? command.nsfw ?? false,
        integration_types: body.integration_types ?? command.integration_types,
        contexts: body.contexts ?? command.contexts,
        handler: body.handler ?? command.handler ?? 0,
        version: util_1.Snowflake.generate(),
    });
    return command;
}
function serializeIfExisting(command) {
    return command.id ? { type: command.type, name: command.name, description: command.description } : {};
}
async function upsert(applicationId, guildId, body) {
    const type = body.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT;
    const existing = await database_1.ApplicationCommand.findOne({
        where: {
            application_id: applicationId,
            guild_id: guildId ?? (0, typeorm_1.IsNull)(),
            name: body.name?.trim(),
            type,
        },
    });
    const command = apply(existing ?? database_1.ApplicationCommand.create({ id: util_1.Snowflake.generate() }), body, applicationId, guildId);
    await command.save();
    return { command, created: !existing };
}
async function emitCommandIndexUpdate(applicationId, guildId) {
    // Global commands also reach everyone who installed the app on their account, whose index only refreshes on this event.
    if (!guildId) {
        const installs = await database_1.ApplicationAuthorization.find({
            where: { application_id: applicationId, integration_type: 1 },
            select: { user_id: true },
        });
        await Promise.all(installs.map((install) => (0, util_1.emitEvent)({
            event: "USER_APPLICATION_UPDATE",
            user_id: install.user_id,
            data: { application_id: applicationId },
        })));
    }
    const guildIds = guildId ? [guildId] : (await database_1.Member.find({ where: { id: applicationId }, select: { guild_id: true } })).map((m) => m.guild_id);
    await Promise.all(guildIds.map(async (id) => {
        const members = await database_1.Member.find({
            where: { guild_id: id, user: { bot: true } },
            select: { id: true },
        });
        const commands = members.length
            ? await database_1.ApplicationCommand.find({
                where: members.flatMap((m) => [
                    { application_id: m.id, guild_id: (0, typeorm_1.IsNull)() },
                    { application_id: m.id, guild_id: id },
                ]),
                select: { type: true },
            })
            : [];
        const counts = { 1: 0, 2: 0, 3: 0 };
        for (const c of commands)
            counts[c.type ?? 1] = (counts[c.type ?? 1] ?? 0) + 1;
        await (0, util_1.emitEvent)({
            event: "GUILD_APPLICATION_COMMAND_INDEX_UPDATE",
            guild_id: id,
            data: { guild_id: id, application_command_counts: counts, version: util_1.Snowflake.generate() },
        });
    }));
}
function indexPermissions(overwrites, userId) {
    if (!overwrites?.length)
        return undefined;
    const user = overwrites.find((o) => o.type === 2 && o.id === userId)?.permission;
    const roles = Object.fromEntries(overwrites.filter((o) => o.type === 1).map((o) => [o.id, o.permission]));
    const channels = Object.fromEntries(overwrites.filter((o) => o.type === 3).map((o) => [o.id, o.permission]));
    return {
        ...(user !== undefined && { user }),
        ...(Object.keys(roles).length && { roles }),
        ...(Object.keys(channels).length && { channels }),
    };
}
async function buildCommandIndex(applicationIds, scope) {
    if (!applicationIds.length)
        return { applications: [], application_commands: [], version: "0" };
    const applications = await database_1.Application.find({
        where: { id: (0, typeorm_1.In)(applicationIds) },
        relations: { bot: true },
    });
    const commands = applications.length
        ? await database_1.ApplicationCommand.find({
            where: applications.flatMap((a) => [{ application_id: a.id, guild_id: (0, typeorm_1.IsNull)() }, ...(scope.guildId ? [{ application_id: a.id, guild_id: scope.guildId }] : [])]),
            order: { id: "ASC" },
        })
        : [];
    const visible = commands.filter((c) => {
        if (scope.integrationType !== undefined && !(c.integration_types?.length ? c.integration_types : [0]).includes(scope.integrationType))
            return false;
        if (c.guild_id || scope.context === undefined)
            return true;
        if (c.contexts?.length)
            return c.contexts.includes(scope.context);
        return scope.context !== 1 || c.dm_permission !== false;
    });
    const overwrites = scope.guildId && applications.length
        ? await database_1.ApplicationCommandPermission.find({
            where: { guild_id: scope.guildId, application_id: (0, typeorm_1.In)(applications.map((a) => a.id)) },
        })
        : [];
    const overwritesFor = (id) => indexPermissions(overwrites.find((o) => o.id === id)?.permissions, scope.userId);
    return {
        applications: applications.map((a) => ({
            id: a.id,
            permissions: overwritesFor(a.id),
            name: a.name,
            description: a.description ?? "",
            icon: a.icon ?? null,
            flags: a.flags ?? 0,
            bot_id: a.bot?.id,
            bot: a.bot?.toPublicUser(),
        })),
        application_commands: visible.map((c) => ({
            ...serializeCommand(c),
            guild_id: c.guild_id ?? undefined,
            permissions: overwritesFor(c.id),
        })),
        version: visible.reduce((v, c) => (BigInt(c.version) > BigInt(v) ? String(c.version) : v), "0"),
    };
}
async function canUseCommand(command, guildId, userId, roleIds, channelId) {
    const rows = await database_1.ApplicationCommandPermission.find({
        where: { guild_id: guildId, id: (0, typeorm_1.In)([command.id, command.application_id]) },
    });
    const merged = new Map();
    for (const o of rows.find((r) => r.id === command.application_id)?.permissions ?? [])
        merged.set(`${o.type}:${o.id}`, o);
    for (const o of rows.find((r) => r.id === command.id)?.permissions ?? [])
        merged.set(`${o.type}:${o.id}`, o);
    const overwrites = [...merged.values()];
    const allChannels = (BigInt(guildId) - 1n).toString();
    const channel = overwrites.find((o) => o.type === 3 && o.id === channelId) ?? overwrites.find((o) => o.type === 3 && o.id === allChannels);
    const user = overwrites.find((o) => o.type === 2 && o.id === userId);
    const roles = overwrites.filter((o) => o.type === 1 && o.id !== guildId && roleIds.includes(o.id));
    const everyone = overwrites.find((o) => o.type === 1 && o.id === guildId);
    const explicit = user ? user.permission : roles.length ? roles.some((r) => r.permission) : undefined;
    const member = explicit ?? everyone?.permission ?? true;
    return { allowed: (channel?.permission ?? true) && member, explicit: explicit === true };
}
async function assertCanReadPermissions(req) {
    const applicationId = req.params.application_id;
    const guildId = req.params.guild_id;
    if (!(await database_1.Member.exists({ where: { guild_id: guildId, id: applicationId } })))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id === applicationId)
        return;
    const permission = await (0, util_1.getPermission)(req.user_id, guildId);
    permission.hasThrow("MANAGE_GUILD");
}
function commandPermissionsListRouter() {
    const router = (0, express_1.Router)({ mergeParams: true });
    router.get("/", (0, middlewares_1.route)({ oauth2: ["applications.commands.permissions.update"] }), async (req, res) => {
        await assertCanReadPermissions(req);
        const rows = await database_1.ApplicationCommandPermission.find({
            where: {
                guild_id: req.params.guild_id,
                application_id: req.params.application_id,
            },
        });
        res.json(rows.map((r) => r.toJSON()));
    });
    return router;
}
function commandPermissionsRouter() {
    const router = (0, express_1.Router)({ mergeParams: true });
    const target = async (req) => {
        const applicationId = req.params.application_id;
        const guildId = req.params.guild_id;
        const commandId = req.params.command_id;
        if (!/^\d+$/.test(commandId))
            throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION_COMMAND;
        if (commandId !== applicationId) {
            const exists = await database_1.ApplicationCommand.exists({
                where: [
                    { id: commandId, application_id: applicationId, guild_id: (0, typeorm_1.IsNull)() },
                    { id: commandId, application_id: applicationId, guild_id: guildId },
                ],
            });
            if (!exists)
                throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION_COMMAND;
        }
        return { applicationId, guildId, commandId };
    };
    router.get("/", (0, middlewares_1.route)({ oauth2: ["applications.commands.permissions.update"] }), async (req, res) => {
        await assertCanReadPermissions(req);
        const { guildId, commandId } = await target(req);
        const row = await database_1.ApplicationCommandPermission.findOne({
            where: { id: commandId, guild_id: guildId },
        });
        if (!row)
            throw new util_1.ApiError("Unknown application command permissions", 10066, 404);
        res.json(row.toJSON());
    });
    router.put("/", (0, middlewares_1.route)({
        requestBody: "ApplicationCommandPermissionsUpdateSchema",
        oauth2: ["applications.commands.permissions.update"],
    }), async (req, res) => {
        if (req.user_bot)
            throw util_1.DiscordApiErrors.BOT_PROHIBITED_ENDPOINT;
        const { applicationId, guildId, commandId } = await target(req);
        if (!(await database_1.Member.exists({ where: { guild_id: guildId, id: applicationId } })))
            throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
        const permission = await (0, util_1.getPermission)(req.user_id, guildId);
        permission.hasThrow("MANAGE_GUILD");
        permission.hasThrow("MANAGE_ROLES");
        const body = req.body;
        if (body.permissions.length > 100)
            throw (0, util_1.FieldErrors)({
                permissions: { code: "BASE_TYPE_MAX_LENGTH", message: "Must be 100 or fewer in length." },
            });
        const row = database_1.ApplicationCommandPermission.create({
            id: commandId,
            guild_id: guildId,
            application_id: applicationId,
            permissions: body.permissions,
        });
        if (body.permissions.length)
            await row.save();
        else
            await database_1.ApplicationCommandPermission.delete({ id: commandId, guild_id: guildId });
        await (0, util_1.emitEvent)({
            event: "APPLICATION_COMMAND_PERMISSIONS_UPDATE",
            guild_id: guildId,
            data: row.toJSON(),
        });
        res.json(row.toJSON());
    });
    return router;
}
function commandListRouter() {
    const router = (0, express_1.Router)({ mergeParams: true });
    router.get("/", (0, middlewares_1.route)({
        query: { with_localizations: { type: "boolean", required: false } },
        oauth2: ["applications.commands", "applications.commands.update"],
    }), async (req, res) => {
        const application = await assertCanManageCommands(req);
        const commands = await database_1.ApplicationCommand.find({
            where: {
                application_id: application.id,
                guild_id: req.params.guild_id ?? (0, typeorm_1.IsNull)(),
            },
            order: { id: "ASC" },
        });
        res.json(commands.map(serializeCommand));
    });
    router.post("/", (0, middlewares_1.route)({
        requestBody: "ApplicationCommandCreateSchema",
        oauth2: ["applications.commands.update"],
    }), async (req, res) => {
        const application = await assertCanManageCommands(req);
        const { command, created } = await upsert(application.id, req.params.guild_id, req.body);
        await emitCommandIndexUpdate(application.id, req.params.guild_id);
        res.status(created ? 201 : 200).json(serializeCommand(command));
    });
    router.put("/", (0, middlewares_1.route)({
        requestBody: "BulkApplicationCommandCreateSchema",
        oauth2: ["applications.commands.update"],
    }), async (req, res) => {
        const application = await assertCanManageCommands(req);
        const guildId = req.params.guild_id;
        const body = req.body;
        if (body.length > 110)
            throw (0, util_1.FieldErrors)({
                _errors: { code: "BASE_TYPE_MAX_LENGTH", message: "Must be 110 or fewer in length." },
            });
        body.forEach((c, i) => validate(c, `${i}.`));
        const keep = new Set(body.map((c) => `${c.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT}:${c.name.trim()}`));
        const existing = await database_1.ApplicationCommand.find({
            where: { application_id: application.id, guild_id: guildId ?? (0, typeorm_1.IsNull)() },
        });
        const stale = existing.filter((c) => !keep.has(`${c.type ?? schemas_1.ApplicationCommandType.CHAT_INPUT}:${c.name}`));
        if (stale.length)
            await database_1.ApplicationCommand.delete(stale.map((c) => c.id));
        const saved = [];
        for (const c of body)
            saved.push((await upsert(application.id, guildId, c)).command);
        await emitCommandIndexUpdate(application.id, guildId);
        res.json(saved.map(serializeCommand));
    });
    return router;
}
function commandRouter() {
    const router = (0, express_1.Router)({ mergeParams: true });
    const find = async (req) => {
        const application = await assertCanManageCommands(req);
        const command = await database_1.ApplicationCommand.findOne({
            where: {
                application_id: application.id,
                id: req.params.command_id,
                guild_id: req.params.guild_id ?? (0, typeorm_1.IsNull)(),
            },
        });
        if (!command)
            throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION_COMMAND;
        return { application, command };
    };
    router.get("/", (0, middlewares_1.route)({ oauth2: ["applications.commands", "applications.commands.update"] }), async (req, res) => {
        const { command } = await find(req);
        res.json(serializeCommand(command));
    });
    router.patch("/", (0, middlewares_1.route)({
        requestBody: "ApplicationCommandModifySchema",
        oauth2: ["applications.commands.update"],
    }), async (req, res) => {
        const { application, command } = await find(req);
        const body = req.body;
        apply(command, {
            ...body,
            name: body.name ?? command.name,
            type: command.type,
        }, application.id, command.guild_id ?? undefined);
        await command.save();
        await emitCommandIndexUpdate(application.id, command.guild_id ?? undefined);
        res.json(serializeCommand(command));
    });
    router.delete("/", (0, middlewares_1.route)({ oauth2: ["applications.commands.update"] }), async (req, res) => {
        const { application, command } = await find(req);
        await database_1.ApplicationCommand.delete({ id: command.id });
        await emitCommandIndexUpdate(application.id, command.guild_id ?? undefined);
        res.sendStatus(204);
    });
    return router;
}
//# sourceMappingURL=ApplicationCommands.js.map