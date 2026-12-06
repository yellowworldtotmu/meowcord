"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDirectoryApplication = exports.isDiscoverable = void 0;
exports.ensureInteractionKeys = ensureInteractionKeys;
exports.postSignedInteraction = postSignedInteraction;
exports.verifyInteractionsEndpoint = verifyInteractionsEndpoint;
exports.toPublicApplication = toPublicApplication;
exports.activityConfig = activityConfig;
exports.findPublicApplications = findPublicApplications;
exports.toDirectoryApplication = toDirectoryApplication;
exports.profileApplication = profileApplication;
exports.toOwnedApplication = toOwnedApplication;
exports.listDirectoryApplications = listDirectoryApplications;
const node_crypto_1 = require("node:crypto");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const applicationOutbound_1 = require("@spacebar/api/util/utility/applicationOutbound");
const ApplicationCommands_1 = require("./ApplicationCommands");
const util_1 = require("@spacebar/util");
async function ensureInteractionKeys(applicationId) {
    const app = await database_1.Application.findOneOrFail({
        where: { id: applicationId },
        select: { id: true, verify_key: true, interactions_private_key: true },
    });
    if (app.interactions_private_key && /^[0-9a-f]{64}$/.test(app.verify_key))
        return app.interactions_private_key;
    const { publicKey, privateKey } = (0, node_crypto_1.generateKeyPairSync)("ed25519");
    const verifyKey = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
    const pem = privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    await database_1.Application.update({ id: applicationId }, { verify_key: verifyKey, interactions_private_key: pem });
    return pem;
}
async function postSignedInteraction(url, privateKeyPem, payload, signatureOverride, applicationId, { signal, timeoutMs = 3000 } = {}) {
    const endpoint = new URL(url);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password)
        throw new Error("Interactions endpoint must use HTTPS without credentials");
    return (0, applicationOutbound_1.withApplicationOutbound)(applicationId ?? endpoint.origin, async () => {
        const body = JSON.stringify(payload);
        if (Buffer.byteLength(body) > 5 * 1024 * 1024)
            throw new Error("Interaction request exceeds byte limit");
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const signature = signatureOverride ?? (0, node_crypto_1.sign)(null, Buffer.from(timestamp + body), (0, node_crypto_1.createPrivateKey)(privateKeyPem)).toString("hex");
        return (0, util_1.fetchPublicUrl)(url, {
            method: "POST",
            redirect: "error",
            headers: {
                "content-type": "application/json",
                "user-agent": "Discord-Interactions/1.0 (+https://discord.com)",
                "x-signature-ed25519": signature,
                "x-signature-timestamp": timestamp,
            },
            body,
            signal,
        }, 0, { maxBytes: 5 * 1024 * 1024, timeoutMs });
    });
}
async function verifyInteractionsEndpoint(applicationId, url) {
    const key = await ensureInteractionKeys(applicationId);
    const ping = {
        id: util_1.Snowflake.generate(),
        application_id: applicationId,
        type: 1,
        token: (0, node_crypto_1.randomBytes)(32).toString("base64url"),
        version: 1,
    };
    const ok = await postSignedInteraction(url, key, ping, undefined, applicationId)
        .then(async (res) => res.ok && (await res.json()).type === 1)
        .catch(() => false);
    const rejectsForgery = await postSignedInteraction(url, key, ping, "00".repeat(64), applicationId)
        .then((res) => res.status === 401)
        .catch(() => false);
    return ok && rejectsForgery;
}
const isDiscoverable = (app) => app.discoverability_state === 3 || app.discoverability_state === 4;
exports.isDiscoverable = isDiscoverable;
function toPublicApplication(app) {
    return {
        id: app.id,
        name: app.name,
        icon: app.icon ?? null,
        description: app.description ?? "",
        summary: app.summary ?? "",
        type: null,
        cover_image: app.cover_image ?? undefined,
        flags: app.flags ?? 0,
        hook: app.hook,
        bot_public: app.bot_public ?? true,
        bot_require_code_grant: app.bot_require_code_grant ?? false,
        verify_key: app.verify_key,
        tags: app.tags ?? [],
        guild_id: app.guild_id ?? undefined,
        terms_of_service_url: app.terms_of_service_url ?? undefined,
        privacy_policy_url: app.privacy_policy_url ?? undefined,
        custom_install_url: app.custom_install_url ?? undefined,
        install_params: app.integration_types_config
            ? app.integration_types_config["0"]?.oauth2_install_params
            : (app.install_params ?? { scopes: ["bot", "applications.commands"], permissions: "0" }),
        integration_types_config: app.integration_types_config ?? {
            "0": {
                oauth2_install_params: app.install_params ?? {
                    scopes: ["bot", "applications.commands"],
                    permissions: "0",
                },
            },
            "1": { oauth2_install_params: { scopes: ["applications.commands"], permissions: "0" } },
        },
        is_monetized: false,
        is_verified: false,
        is_discoverable: (0, exports.isDiscoverable)(app),
        storefront_available: false,
        ...(app.bot && { bot: app.bot.toPublicUser() }),
    };
}
const activityPlatformConfig = {
    label_type: 0,
    label_from: null,
    label_until: null,
    release_phase: "global_launch",
    omit_badge_from_surfaces: [],
};
function activityConfig(activity) {
    return {
        application_id: activity.application_id,
        activity_preview_video_asset_id: null,
        supported_platforms: ["web"],
        default_orientation_lock_state: 1,
        tablet_default_orientation_lock_state: 1,
        requires_age_gate: false,
        legacy_responsive_aspect_ratio: false,
        premium_tier_requirement: null,
        free_period_starts_at: null,
        free_period_ends_at: null,
        client_platform_config: {
            web: activityPlatformConfig,
            android: activityPlatformConfig,
            ios: activityPlatformConfig,
        },
        shelf_rank: activity.shelf_rank,
        has_csp_exception: false,
        displays_advertisements: false,
        blocked_locales: [],
        supported_locales: [],
        ...activity.config,
    };
}
async function findPublicApplications(ids) {
    if (!ids.length)
        return [];
    const apps = await database_1.Application.find({ where: { id: (0, typeorm_1.In)(ids) }, relations: { bot: true } });
    const activities = await database_1.EmbeddedActivity.find({
        where: { application_id: (0, typeorm_1.In)(apps.map((a) => a.id)) },
    });
    return apps.map((app) => {
        const activity = activities.find((a) => a.application_id === app.id);
        return {
            ...toPublicApplication(app),
            ...(activity && {
                embedded_activity_config: activityConfig(activity),
                embedded_surfaces: [0],
            }),
        };
    });
}
const isDirectoryApplication = async (app) => (app.bot_public && !!app.bot && (0, exports.isDiscoverable)(app)) || database_1.EmbeddedActivity.exists({ where: { application_id: app.id, on_shelf: true } });
exports.isDirectoryApplication = isDirectoryApplication;
async function toDirectoryApplication(app) {
    const guildCount = app.bot ? await database_1.Member.count({ where: { id: app.bot.id } }) : 0;
    const activity = await database_1.EmbeddedActivity.findOne({ where: { application_id: app.id } });
    const popular = await database_1.ApplicationCommand.find({
        where: { application_id: app.id, guild_id: (0, typeorm_1.IsNull)(), type: 1 },
        order: { id: "ASC" },
        take: 5,
    });
    return {
        ...toPublicApplication(app),
        ...(activity && { embedded_activity_config: activityConfig(activity) }),
        categories: [],
        directory_entry: {
            guild_count: guildCount,
            detailed_description: app.description ?? "",
            short_description: app.summary || app.description || "",
            supported_locales: ["en-US"],
            carousel_items: [],
            popular_application_command_ids: popular.map((c) => c.id),
            popular_application_commands: popular.map(ApplicationCommands_1.serializeCommand),
            external_urls: [],
            type: 1,
        },
        external_assets: [],
    };
}
async function profileApplication(botId) {
    const app = await database_1.Application.findOne({ where: { id: botId } });
    if (!app)
        return undefined;
    const pub = toPublicApplication(app);
    return {
        id: app.id,
        flags: pub.flags,
        verified: false,
        popular_application_command_ids: [],
        custom_install_url: pub.custom_install_url,
        install_params: pub.install_params,
        integration_types_config: pub.integration_types_config,
        storefront_available: false,
    };
}
function toOwnedApplication(app) {
    return {
        ...toPublicApplication(app),
        owner_id: app.owner_id,
        owner: app.owner?.toPublicUser(),
        redirect_uris: app.redirect_uris ?? [],
        interactions_endpoint_url: app.interactions_endpoint_url ?? null,
        rpc_application_state: app.rpc_application_state,
        store_application_state: app.store_application_state,
        verification_state: app.verification_state,
        integration_public: app.integration_public,
        integration_require_code_grant: app.integration_require_code_grant,
        discoverability_state: app.discoverability_state,
        discovery_eligibility_flags: app.discovery_eligibility_flags,
        team: app.team ?? null,
    };
}
async function listDirectoryApplications(query, skip, take) {
    const name = query ? { name: (0, typeorm_1.ILike)(`%${query.replace(/[%_\\]/g, (c) => `\\${c}`)}%`) } : {};
    const activityIds = (await database_1.EmbeddedActivity.find({ where: { on_shelf: true }, select: { application_id: true } })).map((a) => a.application_id);
    const [apps, total] = await database_1.Application.findAndCount({
        where: [{ bot_public: true, bot: { id: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }, discoverability_state: (0, typeorm_1.In)([3, 4]), ...name }, ...(activityIds.length ? [{ id: (0, typeorm_1.In)(activityIds), ...name }] : [])],
        relations: { bot: true },
        order: { name: "ASC" },
        skip,
        take,
    });
    return { applications: await Promise.all(apps.map(toDirectoryApplication)), total };
}
//# sourceMappingURL=Application.js.map