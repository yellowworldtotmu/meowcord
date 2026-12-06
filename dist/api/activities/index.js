"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BUILTIN_ACTIVITIES = exports.APPLICATION_EMBEDDED_RELEASED = exports.APPLICATION_EMBEDDED = void 0;
exports.activityApplication = activityApplication;
exports.testerApplicationIds = testerApplicationIds;
exports.canTestApplication = canTestApplication;
exports.activityShelf = activityShelf;
exports.ownedEmbeddedActivity = ownedEmbeddedActivity;
exports.enableApplicationActivity = enableApplicationActivity;
exports.launchActivity = launchActivity;
exports.initEmbeddedActivities = initEmbeddedActivities;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const systemAccounts_1 = require("@spacebar/api/util/utility/systemAccounts");
const common_1 = require("./common");
const whiteboard_1 = require("./whiteboard");
tslib_1.__exportStar(require("./common"), exports);
exports.APPLICATION_EMBEDDED = 1 << 17;
exports.APPLICATION_EMBEDDED_RELEASED = 1 << 1;
const EMBEDDED_FLAGS = exports.APPLICATION_EMBEDDED_RELEASED | exports.APPLICATION_EMBEDDED | (1 << 20);
const LAUNCHABLE_CHANNELS = [schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE, schemas_1.ChannelType.DM, schemas_1.ChannelType.GROUP_DM];
exports.BUILTIN_ACTIVITIES = { [whiteboard_1.whiteboard.key]: whiteboard_1.whiteboard };
function activityApplication(activity) {
    return {
        ...(0, Application_1.toPublicApplication)(activity.application),
        embedded_activity_config: (0, Application_1.activityConfig)(activity),
        embedded_surfaces: [0],
    };
}
const withAssets = (activity) => [...(activity.application.assets ?? []), ...activity.assets];
async function testerApplicationIds(userId) {
    return (await database_1.ApplicationTester.find({
        where: { user_id: userId, state: database_1.ApplicationTesterState.ACCEPTED },
        select: { application_id: true },
    })).map((t) => t.application_id);
}
async function canTestApplication(userId, application) {
    return (application.owner_id === userId ||
        database_1.ApplicationTester.exists({
            where: {
                application_id: application.id,
                user_id: userId,
                state: database_1.ApplicationTesterState.ACCEPTED,
            },
        }));
}
async function activityShelf(userId) {
    const shelved = await database_1.EmbeddedActivity.find({
        where: { on_shelf: true },
        relations: { application: { bot: true } },
        order: { shelf_rank: "ASC" },
    });
    const testerIds = userId ? await testerApplicationIds(userId) : [];
    const developing = userId
        ? await database_1.EmbeddedActivity.find({
            where: [
                { on_shelf: false, builtin: (0, typeorm_1.IsNull)(), application: { owner_id: userId } },
                ...(testerIds.length ? [{ on_shelf: false, builtin: (0, typeorm_1.IsNull)(), application_id: (0, typeorm_1.In)(testerIds) }] : []),
            ],
            relations: { application: { bot: true } },
            order: { shelf_rank: "ASC" },
        })
        : [];
    const activities = [...shelved, ...developing].filter((a) => a.application.flags & exports.APPLICATION_EMBEDDED);
    return {
        activities: activities.map(Application_1.activityConfig),
        applications: activities.map(activityApplication),
        assets: Object.fromEntries(activities.map((a) => [a.application_id, withAssets(a)])),
    };
}
async function ensureEntryPoint(applicationId, name) {
    const command = {
        name: "launch",
        description: `Launch ${name}`.slice(0, 100),
        handler: schemas_1.ApplicationCommandHandlerType.DISCORD_LAUNCH_ACTIVITY,
        integration_types: [0, 1],
        contexts: [0, 1, 2],
    };
    const existing = await database_1.ApplicationCommand.findOne({
        where: { application_id: applicationId, type: schemas_1.ApplicationCommandType.PRIMARY_ENTRY_POINT },
    });
    if (!existing)
        await database_1.ApplicationCommand.create({
            application_id: applicationId,
            type: schemas_1.ApplicationCommandType.PRIMARY_ENTRY_POINT,
            options: [],
            ...command,
        }).save();
    else if (existing.description !== command.description || existing.handler !== command.handler)
        await database_1.ApplicationCommand.update({ id: existing.id }, command);
}
async function ownedEmbeddedActivity(applicationId, userId) {
    const app = await database_1.Application.findOne({
        where: { id: applicationId },
        select: { id: true, owner_id: true },
    });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (app.owner_id !== userId)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const activity = await database_1.EmbeddedActivity.findOne({ where: { application_id: app.id } });
    if (!activity || activity.builtin)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    return activity;
}
async function enableApplicationActivity(application) {
    await database_1.EmbeddedActivity.createQueryBuilder()
        .insert()
        .values({
        application_id: application.id,
        url_mappings: [],
        config: {},
        assets: [],
        shelf_rank: 1000,
        on_shelf: false,
    })
        .orIgnore()
        .execute();
    await ensureEntryPoint(application.id, application.name);
}
async function launchActivity(opts) {
    const activity = await database_1.EmbeddedActivity.findOne({
        where: { application_id: opts.applicationId },
        relations: { application: true },
    });
    if (!activity || !(activity.application.flags & exports.APPLICATION_EMBEDDED))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const channel = await database_1.Channel.findOne({
        where: { id: opts.channelId },
        relations: { recipients: true },
    });
    if (!channel)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    if (!LAUNCHABLE_CHANNELS.includes(channel.type))
        throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    const permission = await (0, util_1.getPermission)(opts.userId, channel.guild_id ?? undefined, channel);
    permission.hasThrow("VIEW_CHANNEL");
    if (channel.guild_id)
        permission.hasThrow("USE_EMBEDDED_ACTIVITIES");
    const released = activity.on_shelf || activity.application.flags & exports.APPLICATION_EMBEDDED_RELEASED;
    if (!released &&
        !(await canTestApplication(opts.userId, activity.application)) &&
        !(await database_1.ActivityInstance.exists({
            where: { application_id: activity.application_id, channel_id: channel.id },
        })))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const voiceState = await database_1.VoiceState.findOne({
        where: { user_id: opts.userId, channel_id: channel.id },
    });
    if (!voiceState)
        throw util_1.DiscordApiErrors.TARGET_USER_IS_NOT_CONNECTED_TO_VOICE;
    const ownSession = opts.sessionId && (await database_1.Session.exists({ where: { user_id: opts.userId, session_id: opts.sessionId } }));
    return database_1.ActivityInstances.join({
        applicationId: opts.applicationId,
        channelId: channel.id,
        guildId: channel.guild_id,
        userId: opts.userId,
        sessionId: ownSession ? opts.sessionId : voiceState.session_id,
        nonce: opts.nonce,
    });
}
async function uploadBuiltinAssets(builtin, activity) {
    const read = (file) => node_fs_1.default.readFileSync(node_path_1.default.join(common_1.ACTIVITY_ASSETS, builtin.key, file));
    const upload = async (target, file) => (await (0, util_1.uploadFile)(target, { buffer: read(file), mimetype: "image/png", originalname: file })).id;
    const assets = [];
    for (const asset of builtin.assets)
        assets.push({
            id: await upload(`/app-assets/${activity.application_id}`, asset.file),
            name: asset.name,
            type: 1,
        });
    const icon = await upload(`/app-icons/${activity.application_id}`, builtin.icon);
    const cover = builtin.assets.find((a) => a.name === "embedded_cover");
    const cover_image = cover ? await upload(`/app-icons/${activity.application_id}`, cover.file) : undefined;
    await database_1.EmbeddedActivity.update({ application_id: activity.application_id }, { assets });
    await database_1.Application.update({ id: activity.application_id }, { icon, cover_image });
}
async function ensureBuiltin(builtin) {
    const fields = {
        name: builtin.name,
        description: builtin.description,
        summary: builtin.description,
        tags: builtin.tags,
        flags: EMBEDDED_FLAGS,
    };
    let activity = await database_1.EmbeddedActivity.findOne({
        where: { builtin: builtin.key },
        relations: { application: true },
    });
    if (!activity) {
        const owner = await (0, systemAccounts_1.getSystemAccount)("official");
        const application = await database_1.Application.create({
            id: util_1.Snowflake.generate(),
            ...fields,
            owner,
            verify_key: "",
            bot_public: false,
            hook: false,
            integration_public: false,
            discoverability_state: 1,
        }).save();
        activity = await database_1.EmbeddedActivity.create({
            application_id: application.id,
            builtin: builtin.key,
            url_mappings: [{ prefix: "/", target: `builtin://${builtin.key}` }],
            shelf_rank: builtin.shelfRank,
        }).save();
        activity.application = application;
        console.log(`[Activities] Registered the ${builtin.name} activity (${application.id})`);
    }
    else
        await database_1.Application.update({ id: activity.application_id }, fields);
    await ensureEntryPoint(activity.application_id, builtin.name);
    return activity;
}
async function initEmbeddedActivities({ retryUploads = true } = {}) {
    await database_1.ActivityInstances.sweep();
    for (const builtin of Object.values(exports.BUILTIN_ACTIVITIES)) {
        const activity = await ensureBuiltin(builtin);
        if (activity.assets.length && activity.application.icon)
            continue;
        if (!retryUploads) {
            await uploadBuiltinAssets(builtin, activity);
            continue;
        }
        const attempt = (left) => setTimeout(() => {
            uploadBuiltinAssets(builtin, activity).catch((error) => {
                if (left > 0)
                    return attempt(left - 1);
                console.error(`[Activities] Could not upload the ${builtin.name} images:`, error?.message ?? error);
            });
        }, 2000).unref();
        attempt(5);
    }
}
//# sourceMappingURL=index.js.map