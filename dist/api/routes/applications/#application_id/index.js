"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const activities_1 = require("@spacebar/api/activities");
const ActivityHost_1 = require("@spacebar/api/activities/ActivityHost");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Application",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { owner: true, bot: true },
    });
    if (app.owner.id != req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    if (!/^[0-9a-f]{64}$/.test(app.verify_key)) {
        await (0, Application_1.ensureInteractionKeys)(app.id);
        app.verify_key = (await database_1.Application.findOneOrFail({
            where: { id: app.id },
            select: { id: true, verify_key: true },
        })).verify_key;
    }
    return res.json((0, Application_1.toOwnedApplication)(app));
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "ApplicationModifySchema",
    responses: {
        200: {
            body: "Application",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { owner: true, bot: true },
    });
    if (app.owner.id != req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    await (0, util_2.requireMfaIfEnabled)(req);
    if (body.name?.trim() == "") {
        throw (0, util_1.FieldErrors)({
            name: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    }
    if (body.redirect_uris) {
        const invalid = body.redirect_uris.findIndex((uri) => !(0, util_2.isAllowedRedirectUri)(uri));
        if (invalid !== -1)
            throw (0, util_1.FieldErrors)({
                [`redirect_uris.${invalid}`]: {
                    code: "URL_TYPE_INVALID_URL",
                    message: "Not a well formed URL.",
                },
            });
        body.redirect_uris = [...new Set(body.redirect_uris)];
    }
    if (body.guild_id) {
        const guild = await database_1.Guild.findOneOrFail({
            where: { id: body.guild_id },
            select: { owner_id: true },
        });
        if (guild.owner_id != req.user_id)
            throw new HTTPError_1.HTTPError("You must be the owner of the guild to link it to an application", 400);
    }
    if (body.interactions_endpoint_url !== undefined && body.interactions_endpoint_url !== app.interactions_endpoint_url) {
        if (body.interactions_endpoint_url && !(await (0, Application_1.verifyInteractionsEndpoint)(app.id, body.interactions_endpoint_url)))
            throw (0, util_1.FieldErrors)({
                interactions_endpoint_url: {
                    code: "APPLICATION_INTERACTIONS_ENDPOINT_URL_INVALID",
                    message: "The specified interactions endpoint url could not be verified.",
                },
            });
        app.verify_key = (await database_1.Application.findOneOrFail({
            where: { id: app.id },
            select: { id: true, verify_key: true },
        })).verify_key;
        body.interactions_endpoint_url ||= null;
    }
    if (body.icon) {
        body.icon = await (0, util_1.handleFile)(`/app-icons/${app.id}`, body.icon);
    }
    if (body.cover_image) {
        body.cover_image = await (0, util_1.handleFile)(`/app-icons/${app.id}`, body.cover_image);
    }
    if (body.custom_install_url && !/^https?:$/.test(URL.canParse(body.custom_install_url) ? new URL(body.custom_install_url).protocol : ""))
        throw (0, util_1.FieldErrors)({
            custom_install_url: { code: "URL_TYPE_INVALID_URL", message: "Not a well formed URL." },
        });
    if (body.custom_install_url === "")
        body.custom_install_url = null;
    if (body.integration_types_config) {
        const config = body.integration_types_config;
        if (!config["0"] && !config["1"])
            throw (0, util_1.FieldErrors)({
                integration_types_config: {
                    code: "BASE_TYPE_REQUIRED",
                    message: "Pick at least one installation context.",
                },
            });
        for (const [type, entry] of Object.entries(config)) {
            const params = entry?.oauth2_install_params;
            if (!params)
                continue;
            const allowed = type === "1" ? ["applications.commands"] : ["bot", "applications.commands", "webhook.incoming"];
            if (!params.scopes.length || params.scopes.some((scope) => !allowed.includes(scope)) || !/^\d+$/.test(params.permissions || "0"))
                throw (0, util_1.FieldErrors)({
                    [`integration_types_config.${type}.oauth2_install_params`]: {
                        code: "BASE_TYPE_CHOICES",
                        message: "Invalid install scopes or permissions.",
                    },
                });
            params.permissions = params.scopes.includes("bot") ? params.permissions || "0" : "0";
        }
    }
    for (const key of ["terms_of_service_url", "privacy_policy_url"]) {
        const value = body[key];
        if (value === undefined)
            continue;
        if (!value?.trim()) {
            body[key] = null;
            continue;
        }
        if (!/^https?:$/.test(URL.canParse(value.trim()) ? new URL(value.trim()).protocol : ""))
            throw (0, util_1.FieldErrors)({
                [key]: { code: "URL_TYPE_INVALID_URL", message: "Not a well formed URL." },
            });
        body[key] = value.trim();
    }
    if (body.tags) {
        body.tags = [...new Set(body.tags.map((tag) => tag.trim()).filter(Boolean))];
        const invalid = body.tags.findIndex((tag) => tag.length > 20);
        if (invalid !== -1)
            throw (0, util_1.FieldErrors)({
                [`tags.${invalid}`]: {
                    code: "BASE_TYPE_MAX_LENGTH",
                    message: "Tags can be up to 20 characters long.",
                },
            });
    }
    const enablesActivity = body.flags !== undefined && !!(body.flags & activities_1.APPLICATION_EMBEDDED) && !(app.flags & activities_1.APPLICATION_EMBEDDED);
    if (body.flags !== undefined) {
        const editable = (1 << 8) | (1 << 13) | (1 << 15) | (1 << 19) | activities_1.APPLICATION_EMBEDDED | activities_1.APPLICATION_EMBEDDED_RELEASED;
        const flags = body.flags & activities_1.APPLICATION_EMBEDDED ? body.flags : body.flags & ~activities_1.APPLICATION_EMBEDDED_RELEASED;
        body.flags = (app.flags & ~editable) | (flags & editable);
    }
    app.assign(body);
    if (body.tags !== undefined)
        app.tags = body.tags;
    if (body.redirect_uris !== undefined)
        app.redirect_uris = body.redirect_uris;
    if (body.integration_types_config !== undefined)
        app.integration_types_config = body.integration_types_config;
    await database_1.Application.getRepository().manager.transaction(async (manager) => {
        await manager.save(app);
        if (app.bot && body.description !== undefined) {
            app.bot.assign({ bio: body.description });
            await manager.save(app.bot);
        }
    });
    if (enablesActivity)
        await (0, activities_1.enableApplicationActivity)(app);
    if (body.flags !== undefined)
        (0, ActivityHost_1.forgetActivityLookup)(app.id);
    return res.json((0, Application_1.toOwnedApplication)(app));
});
router.post("/delete", (0, middlewares_1.route)({
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { bot: true, owner: true },
    });
    if (app.owner.id != req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    await (0, util_2.requireMfaIfEnabled)(req);
    if (app.bot) {
        const memberships = await database_1.Member.find({
            where: { id: app.bot.id, guild: { owner_id: (0, typeorm_1.Not)(app.bot.id) } },
            select: { guild_id: true },
        });
        for (const { guild_id } of memberships) {
            await database_1.Member.removeFromGuild(app.bot.id, guild_id);
            await (0, util_1.emitEvent)({
                event: "GUILD_INTEGRATIONS_UPDATE",
                guild_id,
                data: { guild_id },
            });
            await (0, ApplicationCommands_1.emitCommandIndexUpdate)(app.id, guild_id);
        }
        await (0, util_2.revokeSessions)(app.bot.id);
        await database_1.User.update({ id: app.bot.id }, {
            deleted: true,
            username: "Deleted User",
            discriminator: "0000",
            global_name: null,
            avatar: () => "NULL",
            banner: () => "NULL",
            bio: "",
        });
    }
    await database_1.ApplicationCommand.delete({ application_id: app.id });
    await database_1.Message.update({ application_id: app.id }, { application_id: () => "NULL" });
    await database_1.Application.delete({ id: app.id });
    res.send().status(200);
});
exports.default = router;
//# sourceMappingURL=index.js.map