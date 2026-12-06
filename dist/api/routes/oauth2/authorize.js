"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const util_2 = require("@spacebar/api/util");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const node_crypto_1 = require("node:crypto");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const QUERY_LIMITS = { client_id: 20, scope: 1024, redirect_uri: 2048, state: 1024, response_type: 32, prompt: 32, integration_type: 8, code_challenge_method: 16 };
const integrationTypeOf = (app, req, body) => {
    const config = app.integration_types_config;
    const requested = body?.integration_type !== undefined && body.integration_type !== null
        ? Number(body.integration_type)
        : req.query.integration_type !== undefined
            ? Number(req.query.integration_type)
            : config && !("0" in config) && "1" in config
                ? 1
                : 0;
    if (config && !(String(requested) in config))
        throw (0, util_1.FieldErrors)({
            integration_type: {
                code: "APPLICATION_INTEGRATION_TYPE_NOT_SUPPORTED",
                message: "This application does not support this installation type.",
            },
        });
    return requested;
};
const pkceOf = (req) => {
    const { code_challenge, code_challenge_method } = req.query;
    if (code_challenge === undefined && code_challenge_method === undefined)
        return undefined;
    if (typeof code_challenge !== "string" || !/^[A-Za-z0-9_-]{43,128}$/.test(code_challenge))
        throw (0, util_1.FieldErrors)({
            code_challenge: { code: "INVALID_OAUTH2_CODE_CHALLENGE", message: "Invalid code_challenge" },
        });
    if (code_challenge_method !== "S256")
        throw (0, util_1.FieldErrors)({
            code_challenge_method: {
                code: "INVALID_OAUTH2_CODE_CHALLENGE_METHOD",
                message: "code_challenge_method must be S256",
            },
        });
    return code_challenge;
};
const invalidRedirect = () => (0, util_1.FieldErrors)({
    redirect_uri: { code: "INVALID_OAUTH2_REDIRECT_URI", message: "Invalid OAuth2 redirect_uri" },
});
const redirectFor = (app, redirect_uri) => {
    if (typeof redirect_uri === "string" && redirect_uri) {
        if (!app.redirect_uris?.includes(redirect_uri) || !(0, util_2.isAllowedRedirectUri)(redirect_uri))
            throw invalidRedirect();
        return redirect_uri;
    }
    if (redirect_uri !== undefined)
        throw invalidRedirect();
    return app.redirect_uris?.length === 1 && (0, util_2.isAllowedRedirectUri)(app.redirect_uris[0]) ? app.redirect_uris[0] : null;
};
router.get("/", (0, middlewares_1.route)({
    query: {
        client_id: {
            type: "string",
        },
    },
    responses: {
        // TODO: I really didn't feel like typing all of it out
        200: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    // const { client_id, scope, response_type, redirect_url } = req.query;
    (0, inputCaps_1.assertMaxLengths)(req.query, QUERY_LIMITS);
    const { client_id } = req.query;
    if (!client_id) {
        throw (0, util_1.FieldErrors)({
            client_id: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    }
    const app = await database_1.Application.findOne({
        where: {
            id: client_id,
        },
        relations: { bot: true },
    });
    // TODO: use DiscordApiErrors
    // findOneOrFail throws code 404
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const integrationType = integrationTypeOf(app, req);
    const scopes = (0, util_2.parseOAuth2Scopes)(req.query.scope, integrationType === 1 ? ["applications.commands"] : ["bot"]);
    if (!app.bot && scopes.includes("bot") && integrationType !== 1)
        throw util_1.DiscordApiErrors.OAUTH2_APPLICATION_BOT_ABSENT;
    if (req.query.response_type === "code" || req.query.response_type === "token")
        redirectFor(app, req.query.redirect_uri);
    pkceOf(req);
    const existing = await database_1.ApplicationAuthorization.findOne({
        where: { user_id: req.user_id, application_id: app.id },
    });
    const bot = app.bot;
    delete app.bot;
    const user = await database_1.User.findOneOrFail({
        where: {
            id: req.user_id,
            bot: false,
        },
        select: { id: true, username: true, avatar: true, discriminator: true, public_flags: true },
    });
    const guilds = await database_1.Member.find({
        where: {
            id: req.user_id,
        },
        relations: { guild: true, roles: true, user: true },
        select: {
            guild: { id: true, name: true, icon: true, mfa_level: true, owner_id: true },
            roles: { id: true, permissions: true },
            user: { flags: true },
        },
    });
    const guildIds = [...new Set(guilds.map((member) => member.guild.id))];
    const defaultRoles = guildIds.length ? await database_1.Role.find({ where: { id: (0, typeorm_1.In)(guildIds) }, select: { id: true, permissions: true } }) : [];
    const defaultRolesByGuild = new Map(defaultRoles.map((role) => [role.id, role]));
    const guildsWithPermissions = guilds.map((x) => {
        const defaultRole = defaultRolesByGuild.get(x.guild.id);
        const roles = [...(x.roles ?? [])];
        if (defaultRole && !roles.some((role) => role.id === defaultRole.id))
            roles.push(defaultRole);
        const perms = util_1.Permissions.finalPermission({
            user: {
                id: user.id,
                roles: roles.map((role) => role.id),
                communication_disabled_until: x.communication_disabled_until,
                flags: x.user.flags,
            },
            guild: {
                roles,
                id: x.guild.id,
                owner_id: x.guild.owner_id, // ownerless guilds...?
            },
        });
        return {
            id: x.guild.id,
            name: x.guild.name,
            icon: x.guild.icon,
            mfa_level: x.guild.mfa_level,
            permissions: perms.bitfield.toString(),
        };
    });
    return res.json({
        guilds: guildsWithPermissions,
        user: {
            id: user.id,
            username: user.username,
            avatar: user.avatar,
            avatar_decoration: null, // TODO
            discriminator: user.discriminator,
            public_flags: user.public_flags,
        },
        application: {
            id: app.id,
            name: app.name,
            icon: app.icon,
            description: app.description,
            summary: app.summary,
            type: app.type,
            hook: app.hook,
            guild_id: null, // TODO support guilds
            bot_public: app.bot_public,
            bot_require_code_grant: app.bot_require_code_grant,
            verify_key: app.verify_key,
            flags: app.flags,
        },
        bot: bot && {
            id: bot.id,
            username: bot.username,
            avatar: bot.avatar,
            avatar_decoration: null, // TODO
            discriminator: bot.discriminator,
            public_flags: bot.public_flags,
            bot: true,
            approximated_guild_count: await database_1.Member.count({ where: { id: bot.id } }),
        },
        redirect_uri: typeof req.query.redirect_uri === "string" ? req.query.redirect_uri : undefined,
        authorized: integrationType === 1 ? existing?.integration_type === 1 : !scopes.includes("bot") && !!existing && scopes.every((scope) => existing.scopes.includes(scope)),
    });
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "ApplicationAuthorizeSchema",
    query: {
        client_id: {
            type: "string",
        },
    },
    responses: {
        200: {
            body: "OAuthAuthorizeResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    // const { client_id, scope, response_type, redirect_url } = req.query;
    (0, inputCaps_1.assertMaxLengths)(req.query, QUERY_LIMITS);
    const { client_id } = req.query;
    if (!client_id) {
        throw (0, util_1.FieldErrors)({
            client_id: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    }
    if (!body.authorize)
        return res.json({ location: "/oauth2/authorized" });
    const app = await database_1.Application.findOne({
        where: {
            id: client_id,
        },
        relations: { bot: true },
    });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const integrationType = integrationTypeOf(app, req, body);
    const scopes = (0, util_2.parseOAuth2Scopes)(req.query.scope, integrationType === 1 ? ["applications.commands"] : ["bot"]);
    const code_challenge = pkceOf(req);
    const authorizeUser = async (type) => {
        const existing = await database_1.ApplicationAuthorization.findOne({
            where: { user_id: req.user_id, application_id: app.id },
        });
        const authorization = await database_1.ApplicationAuthorization.save({
            ...(existing ?? { id: util_1.Snowflake.generate(), created_at: new Date() }),
            user_id: req.user_id,
            application_id: app.id,
            integration_type: type === 1 ? 1 : (existing?.integration_type ?? 0),
            scopes: [...new Set([...(existing?.scopes ?? []), ...scopes.filter((scope) => scope !== "bot")])],
        });
        await (0, util_1.emitEvent)({
            event: "OAUTH2_TOKEN_CREATE",
            user_id: req.user_id,
            data: {
                id: authorization.id,
                scopes: authorization.scopes,
                application: (0, Application_1.toPublicApplication)(app),
            },
        });
        // the client only refetches the commands of user installed apps when told to
        if (authorization.integration_type === 1)
            await (0, util_1.emitEvent)({
                event: "USER_APPLICATION_UPDATE",
                user_id: req.user_id,
                data: { application_id: app.id },
            });
        return authorization;
    };
    const codeFor = (guild_id) => (0, util_2.signTicket)({
        typ: "oauth2_code",
        uid: req.user_id,
        app: app.id,
        scopes,
        redirect_uri: typeof req.query.redirect_uri === "string" ? req.query.redirect_uri : undefined,
        cc: code_challenge,
        guild_id,
        n: (0, node_crypto_1.randomBytes)(8).toString("hex"),
    }, util_2.OAUTH2_CODE_TTL);
    if (integrationType === 1) {
        await authorizeUser(1);
        return res.json({ location: "/oauth2/authorized" });
    }
    if (!scopes.includes("bot")) {
        const response_type = req.query.response_type ?? "code";
        if (response_type !== "code" && response_type !== "token")
            throw (0, util_1.FieldErrors)({
                response_type: { code: "INVALID_RESPONSE_TYPE", message: "Invalid response_type" },
            });
        const redirect = redirectFor(app, req.query.redirect_uri);
        const authorization = await authorizeUser(0);
        if (response_type === "token") {
            const token = await (0, util_2.issueOAuth2Token)({
                user_id: req.user_id,
                application_id: app.id,
                authorization_id: authorization.id,
                scopes,
                refresh: false,
            });
            const fragment = new URLSearchParams({
                token_type: token.token_type,
                access_token: token.access_token,
                expires_in: String(token.expires_in),
                scope: token.scope,
                ...(typeof req.query.state === "string" && { state: req.query.state }),
            });
            return res.json({ location: `${redirect ?? "/oauth2/authorized"}#${fragment}` });
        }
        if (!redirect)
            return res.json({ location: "/oauth2/authorized" });
        const location = new URL(redirect);
        location.searchParams.set("code", codeFor());
        if (typeof req.query.state === "string")
            location.searchParams.set("state", req.query.state);
        return res.json({ location: location.toString() });
    }
    if (!app.bot)
        throw util_1.DiscordApiErrors.OAUTH2_APPLICATION_BOT_ABSENT;
    if (app.bot_public === false && app.owner_id !== req.user_id)
        throw new HTTPError_1.HTTPError("This bot is private, so only its owner can add it to servers.", 403);
    if (app.bot_require_code_grant && req.query.response_type !== "code")
        throw new HTTPError_1.HTTPError("This bot can only be added through the full OAuth2 code grant flow.", 400);
    if (!body.guild_id)
        throw (0, util_1.FieldErrors)({
            guild_id: { code: "BASE_TYPE_REQUIRED", message: req.t("common:field.BASE_TYPE_REQUIRED") },
        });
    const perms = await (0, util_1.getPermission)(req.user_id, body.guild_id, undefined, {
        member_relations: ["user"],
    });
    if (Object.keys(perms.cache || {}).length > 0 && perms.cache.member?.user.bot)
        throw util_1.DiscordApiErrors.UNAUTHORIZED;
    perms.hasThrow("MANAGE_GUILD");
    if (await database_1.Member.exists({ where: { id: app.bot.id, guild_id: body.guild_id } }))
        return res.json({ location: "/oauth2/authorized" });
    await database_1.Member.addToGuild(app.bot.id, body.guild_id);
    await database_1.AuditLog.log({
        guild_id: body.guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.BOT_ADD,
        target_id: app.bot.id,
    });
    await database_1.AuditLog.log({
        guild_id: body.guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.INTEGRATION_CREATE,
        target_id: app.id,
        changes: database_1.AuditLog.diff({}, { type: "discord", name: app.name }, ["type", "name"]),
    });
    const permissions = (/^\d+$/.test(body.permissions ?? "") ? BigInt(body.permissions) : 0n) & perms.bitfield;
    const existingRoles = (await database_1.Role.find({ where: { guild_id: body.guild_id, managed: true } })).filter((role) => role.tags?.bot_id === app.bot.id);
    for (const stale of existingRoles.slice(permissions ? 1 : 0)) {
        await database_1.Role.delete({ id: stale.id });
        await (0, util_1.emitEvent)({
            event: "GUILD_ROLE_DELETE",
            guild_id: body.guild_id,
            data: { guild_id: body.guild_id, role_id: stale.id },
        });
    }
    const [existingRole] = existingRoles;
    if (permissions && existingRole) {
        existingRole.permissions = permissions.toString();
        existingRole.name = app.name;
        await existingRole.save();
        await (0, util_1.emitEvent)({
            event: "GUILD_ROLE_UPDATE",
            guild_id: body.guild_id,
            data: { guild_id: body.guild_id, role: existingRole },
        });
        await database_1.Member.addRole(app.bot.id, body.guild_id, existingRole.id);
    }
    else if (permissions) {
        const role = database_1.Role.create({
            managed: true,
            name: app.name,
            permissions: permissions.toString(),
            guild_id: body.guild_id,
            color: 0,
            colors: { primary_color: 0 },
            hoist: false,
            mentionable: false,
            position: 1,
            tags: { bot_id: app.bot.id },
        });
        await role.save();
        await (0, util_1.emitEvent)({
            event: "GUILD_ROLE_CREATE",
            guild_id: body.guild_id,
            data: { guild_id: body.guild_id, role },
        });
        await database_1.Member.addRole(app.bot.id, body.guild_id, role.id);
    }
    await (0, util_1.emitEvent)({
        event: "GUILD_INTEGRATIONS_UPDATE",
        guild_id: body.guild_id,
        data: { guild_id: body.guild_id },
    });
    await (0, ApplicationCommands_1.emitCommandIndexUpdate)(app.id, body.guild_id);
    const redirect = req.query.response_type === "code" ? redirectFor(app, req.query.redirect_uri) : null;
    if (!redirect)
        return res.json({ location: "/oauth2/authorized" });
    await authorizeUser(0);
    const location = new URL(redirect);
    location.searchParams.set("code", codeFor(body.guild_id));
    location.searchParams.set("guild_id", body.guild_id);
    location.searchParams.set("permissions", permissions.toString());
    if (typeof req.query.state === "string")
        location.searchParams.set("state", req.query.state);
    return res.json({ location: location.toString() });
});
exports.default = router;
//# sourceMappingURL=authorize.js.map