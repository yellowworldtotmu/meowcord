"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRESENCE_STALE_AFTER_MS = void 0;
exports.getMostRelevantSession = getMostRelevantSession;
exports.distributePresenceUpdate = distributePresenceUpdate;
exports.getClientPlatform = getClientPlatform;
exports.sanitizeActivities = sanitizeActivities;
exports.isSessionConnected = isSessionConnected;
exports.aggregatePresence = aggregatePresence;
exports.getUserPresences = getUserPresences;
exports.getUserPresence = getUserPresence;
exports.getConnectedSessions = getConnectedSessions;
exports.emitSessionsReplace = emitSessionsReplace;
exports.broadcastPresence = broadcastPresence;
exports.broadcastUserUpdate = broadcastUserUpdate;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const UserFieldCaps_1 = require("./UserFieldCaps");
const AvatarCornerRadius_1 = require("./AvatarCornerRadius");
function getMostRelevantSession(sessions) {
    const statusMap = {
        online: 0,
        idle: 1,
        dnd: 2,
        invisible: 3,
        offline: 4,
        unknown: 5,
    };
    // sort sessions by relevance
    sessions = sessions.sort((a, b) => statusMap[a.status] - statusMap[b.status] + ((a.activities?.length ?? 0) - (b.activities?.length ?? 0)) * 2);
    return sessions[0];
}
async function distributePresenceUpdate(userId, data) {
    let relationships = await database_1.Relationship.find({
        where: { from_id: userId, type: schemas_1.RelationshipType.FRIEND },
        select: { from_id: true, to_id: true },
    });
    for (const rel of relationships)
        await (0, util_1.emitEvent)({
            ...data,
            user_id: rel.to_id,
        });
    // noinspection JSUnusedAssignment - drop array ref
    relationships = undefined;
    let memberGuildIds = (await database_1.Member.find({
        where: { id: userId },
        select: { guild_id: true },
    })).map((x) => x.guild_id);
    for (const rel of memberGuildIds)
        await (0, util_1.emitEvent)({
            ...data,
            guild_id: rel,
        });
    // noinspection JSUnusedAssignment - drop array ref
    memberGuildIds = undefined;
    const recipients = await database_1.Recipient.find({
        where: { user_id: userId, closed: false },
        relations: { channel: true },
    });
    for (const recipient of recipients) {
        const otherRecipients = await database_1.Recipient.find({
            where: { user_id: (0, typeorm_1.Not)(userId), channel_id: recipient.channel_id },
        });
        for (const otherRcpt of otherRecipients) {
            if (otherRcpt.closed)
                continue;
            await (0, util_1.emitEvent)({
                ...data,
                user_id: otherRcpt.user_id,
            });
        }
    }
}
exports.PRESENCE_STALE_AFTER_MS = 90 * 1000;
const PresencePriority = { dnd: 0, online: 1, idle: 2 };
const ClientPlatforms = ["desktop", "mobile", "web", "embedded", "vr"];
function getClientPlatform(properties) {
    const browser = (properties?.browser ?? properties?.$browser ?? "").toLowerCase();
    const os = (properties?.os ?? properties?.$os ?? "").toLowerCase();
    if (browser.includes("android") || browser.includes("ios") || os === "android" || os === "ios")
        return "mobile";
    if (browser === "discord client" || browser.includes("electron"))
        return "desktop";
    if (browser.includes("embedded"))
        return "embedded";
    if (browser.includes("vr"))
        return "vr";
    return "web";
}
const ActivityText = {
    name: 128,
    url: 512,
    details: 128,
    details_url: 512,
    state: 128,
    state_url: 512,
    application_id: 32,
    parent_application_id: 32,
    id: 128,
    sync_id: 128,
    session_id: 128,
    platform: 32,
};
const ActivityScalars = ["type", "created_at", "instance", "flags", "status_display_type"];
const ActivityObjects = {
    timestamps: {},
    emoji: { name: 32, id: 32 },
    party: { id: 128 },
    assets: { large_image: 1024, large_text: 128, large_url: 512, small_image: 1024, small_text: 128, small_url: 512 },
    secrets: { join: 128, spectate: 128, match: 128 },
    metadata: { context_uri: 512, album_id: 128, type: 32 },
};
const ActivityListItems = 10;
const ActivityListText = 512;
const ActivityFallbackText = 32;
const ActivityButtons = 2;
const ActivityButtonLabel = 32;
const ActivityButtonUrl = 512;
function sanitizeActivityScalar(value, max) {
    if (typeof value === "string")
        return (0, UserFieldCaps_1.clampText)(value, max);
    if (typeof value === "number" || typeof value === "boolean" || value === null)
        return value;
    return undefined;
}
function sanitizeActivityObject(value, caps) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        return undefined;
    const entries = Object.entries(value)
        .slice(0, 16)
        .map(([key, item]) => {
        if (Array.isArray(item))
            return [
                key,
                item
                    .slice(0, ActivityListItems)
                    .map((x) => sanitizeActivityScalar(x, ActivityListText))
                    .filter((x) => x !== undefined),
            ];
        return [key, sanitizeActivityScalar(item, caps[key] ?? ActivityFallbackText)];
    })
        .filter(([key, item]) => item !== undefined && key.length <= 64);
    return Object.fromEntries(entries);
}
function sanitizeActivityButtons(value) {
    if (!Array.isArray(value))
        return undefined;
    return value
        .slice(0, ActivityButtons)
        .map((button) => {
        if (typeof button === "string")
            return (0, UserFieldCaps_1.clampText)(button, ActivityButtonLabel);
        if (!button || typeof button !== "object")
            return undefined;
        const { label, url } = button;
        if (typeof label !== "string")
            return undefined;
        return { label: (0, UserFieldCaps_1.clampText)(label, ActivityButtonLabel), ...(typeof url === "string" && { url: (0, UserFieldCaps_1.clampText)(url, ActivityButtonUrl) }) };
    })
        .filter((button) => button !== undefined);
}
function sanitizeActivity(x) {
    const activity = {};
    for (const [key, max] of Object.entries(ActivityText))
        if (typeof x[key] === "string")
            activity[key] = (0, UserFieldCaps_1.clampText)(x[key], max);
    for (const key of ActivityScalars) {
        const value = sanitizeActivityScalar(x[key], ActivityFallbackText);
        if (value !== undefined)
            activity[key] = value;
    }
    for (const [key, caps] of Object.entries(ActivityObjects)) {
        const value = sanitizeActivityObject(x[key], caps);
        if (value)
            activity[key] = value;
    }
    if (Array.isArray(x.supported_platforms))
        activity.supported_platforms = x.supported_platforms
            .slice(0, ActivityListItems)
            .map((platform) => (0, UserFieldCaps_1.clampText)(platform, ActivityFallbackText))
            .filter((platform) => platform !== undefined);
    const buttons = sanitizeActivityButtons(x.buttons);
    if (buttons)
        activity.buttons = buttons;
    return activity;
}
function sanitizeActivities(activities, previous = []) {
    if (!Array.isArray(activities))
        return [];
    return activities
        .filter((x) => !!x && typeof x === "object" && typeof x.name === "string" && Number.isInteger(Number(x.type)))
        .slice(0, 10)
        .map((x) => {
        const activity = sanitizeActivity(x);
        activity.type = Number(x.type);
        activity.created_at ??= previous.find((p) => p.type === activity.type && p.name === activity.name)?.created_at ?? Date.now();
        return activity;
    });
}
function isSessionConnected(session, now = Date.now()) {
    if (!session.status || session.status === "offline")
        return false;
    return (session.last_seen?.getTime() ?? 0) > now - exports.PRESENCE_STALE_AFTER_MS;
}
function aggregatePresence(sessions) {
    const now = Date.now();
    const visible = sessions.filter((s) => isSessionConnected(s, now) && s.status in PresencePriority);
    if (!visible.length)
        return {
            status: "offline",
            activities: [],
            client_status: {},
            processed_at_timestamp: Date.now(),
        };
    const best = (a, b) => (a === undefined || PresencePriority[b] < PresencePriority[a] ? b : a);
    let status;
    const client_status = {};
    const activities = [];
    const seenActivities = new Set();
    for (const session of visible) {
        status = best(status, session.status);
        const platform = ClientPlatforms.find((x) => x === session.client_info?.platform) ?? "web";
        client_status[platform] = best(client_status[platform], session.status);
        for (const activity of session.activities ?? []) {
            const key = activity.type === 4 ? "custom" : `${activity.type}:${activity.application_id ?? activity.name}`;
            if (seenActivities.has(key))
                continue;
            seenActivities.add(key);
            activities.push(activity);
        }
    }
    return {
        status: status,
        activities,
        client_status,
        processed_at_timestamp: Date.now(),
    };
}
async function getUserPresences(userIds) {
    const result = new Map();
    if (!userIds.length)
        return result;
    const sessions = await database_1.Session.find({
        where: { user_id: (0, typeorm_1.In)(userIds), is_admin_session: false, status: (0, typeorm_1.Not)("offline") },
        select: {
            user_id: true,
            status: true,
            activities: true,
            client_status: true,
            client_info: true,
            last_seen: true,
        },
    });
    const byUser = new Map();
    for (const session of sessions)
        byUser.set(session.user_id, [...(byUser.get(session.user_id) ?? []), session]);
    for (const [userId, userSessions] of byUser) {
        const presence = aggregatePresence(userSessions);
        if (presence.status !== "offline")
            result.set(userId, presence);
    }
    return result;
}
async function getUserPresence(userId) {
    return ((await getUserPresences([userId])).get(userId) ?? {
        status: "offline",
        activities: [],
        client_status: {},
        processed_at_timestamp: Date.now(),
    });
}
async function getConnectedSessions(userId) {
    const now = Date.now();
    return (await database_1.Session.find({
        where: { user_id: userId, is_admin_session: false, status: (0, typeorm_1.Not)("offline") },
    })).filter((x) => isSessionConnected(x, now));
}
async function emitSessionsReplace(userId) {
    const sessions = await getConnectedSessions(userId);
    await (0, util_1.emitEvent)({
        event: "SESSIONS_REPLACE",
        user_id: userId,
        data: sessions.map((x) => x.toPrivateGatewayDeviceInfo()),
    });
    return sessions;
}
async function broadcastPresence(userId, user) {
    const [presence, friends, guilds, recipients] = await Promise.all([
        getUserPresence(userId),
        database_1.Relationship.find({
            where: { from_id: userId, type: schemas_1.RelationshipType.FRIEND },
            select: { to_id: true },
        }),
        database_1.Member.find({ where: { id: userId }, select: { guild_id: true } }),
        database_1.Recipient.find({ where: { user_id: userId, closed: false }, select: { channel_id: true } }),
    ]);
    const data = { user: user ?? { id: userId }, ...presence };
    await (0, util_1.emitEvent)({
        event: "PRESENCE_UPDATE",
        user_id: userId,
        data,
    });
    await Promise.all(guilds.map(({ guild_id }) => (0, util_1.emitEvent)({
        event: "PRESENCE_UPDATE",
        guild_id,
        data: { ...data, guild_id },
    })));
    if (!recipients.length)
        return presence;
    const friendIds = new Set(friends.map((x) => x.to_id));
    const others = await database_1.Recipient.find({
        where: {
            channel_id: (0, typeorm_1.In)(recipients.map((x) => x.channel_id)),
            user_id: (0, typeorm_1.Not)(userId),
            closed: false,
        },
        select: { user_id: true },
    });
    const dmUserIds = new Set(others.map((x) => x.user_id).filter((id) => !friendIds.has(id)));
    await Promise.all([...dmUserIds].map((id) => (0, util_1.emitEvent)({ event: "PRESENCE_UPDATE", user_id: id, data })));
    return presence;
}
async function broadcastUserUpdate(userId, pride_badges) {
    const [user, members] = await Promise.all([database_1.User.getPublicUser(userId), database_1.Member.find({ where: { id: userId }, relations: { roles: true } })]);
    if (pride_badges !== undefined)
        Object.assign(user, { pride_badges: [...pride_badges] });
    (0, AvatarCornerRadius_1.withAvatarCornerRadius)(user, user.avatar_corner_radius, true);
    await Promise.all(members.map((member) => (0, util_1.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id: member.guild_id,
        data: {
            ...member.toPublicMember(),
            guild_id: member.guild_id,
            user,
            roles: member.roles.map((x) => x.id).filter((id) => id !== member.guild_id),
        },
    })));
    await broadcastPresence(userId, user);
}
//# sourceMappingURL=Presence.js.map