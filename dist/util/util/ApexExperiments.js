"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inRollout = exports.rolloutBucket = exports.ROLLOUT_BUCKETS = exports.MESSAGE_REMINDER_LIMIT = exports.SAVED_MESSAGE_LIMIT = exports.SCHEDULED_MESSAGE_LIMIT = void 0;
exports.getApexExperiments = getApexExperiments;
exports.getUserExperiments = getUserExperiments;
exports.getGuildExperiments = getGuildExperiments;
const tslib_1 = require("tslib");
const murmurhash3_gc_1 = tslib_1.__importDefault(require("murmurhash-js/murmurhash3_gc"));
const Config_1 = require("./Config");
exports.SCHEDULED_MESSAGE_LIMIT = 25;
exports.SAVED_MESSAGE_LIMIT = 500;
exports.MESSAGE_REMINDER_LIMIT = 100;
const defaults = {
    "2026-08-scheduled-messages": { variant: 1, config: { limit: exports.SCHEDULED_MESSAGE_LIMIT } },
    "2026-03-message-bookmarks": { variant: 1 },
    "2026-07-message-bookmarks-v2": {
        variant: 1,
        config: { b: exports.SAVED_MESSAGE_LIMIT, r: exports.MESSAGE_REMINDER_LIMIT },
    },
    "2026-08-mark-channel-unread": { variant: 1 },
    "2026-03-soundmoji-rendering": { variant: 1 },
    "2026-03-soundmoji-sending": { variant: 2 },
    "2026-09-soundboard-favorites": { variant: 2 },
    "2026-03-friend-request-message": { variant: 1 },
    "2026-09-connected-thread-sidebar": { variant: 1 },
    "2026-03-arborium-highlight": { variant: 1 },
    "2026-05-badge-discovery-milestone-2": { variant: 1 },
    "2026-08-badge-management": { variant: 2 },
};
exports.ROLLOUT_BUCKETS = 10000;
const rolloutBucket = (name, userId) => (0, murmurhash3_gc_1.default)(`${name}:${userId}`) % exports.ROLLOUT_BUCKETS;
exports.rolloutBucket = rolloutBucket;
const inRollout = (name, userId, percent) => (0, exports.rolloutBucket)(name, userId) < Math.round(percent * (exports.ROLLOUT_BUCKETS / 100));
exports.inRollout = inRollout;
const assign = (name, variant, config) => [(0, murmurhash3_gc_1.default)(name), variant, 0, 1, variant, config ? JSON.stringify(config) : undefined];
function getApexExperiments(userId) {
    if (!userId)
        return { assignments: {} };
    const client = Config_1.Config.get().client;
    const rolled = {};
    for (const [name, rollout] of Object.entries(client.rolloutExperiments ?? {}))
        if ((0, exports.inRollout)(name, userId, rollout.percent))
            rolled[name] = rollout.variant;
    const overrides = { ...rolled, ...client.experiments, ...client.userExperiments?.[userId] };
    const assignments = [];
    for (const name of new Set([...Object.keys(defaults), ...Object.keys(overrides)])) {
        const variant = Number(overrides[name] ?? defaults[name]?.variant);
        if (!Number.isInteger(variant) || variant <= 0)
            continue;
        assignments.push(assign(name, variant, defaults[name]?.config));
    }
    return { assignments: { 1: { [userId]: { evaluation_id: null, assignments } } } };
}
const userExperimentDefaults = {
    "2023-09_iar_user_reporting": 1,
};
function getUserExperiments(userId) {
    if (!userId)
        return [];
    return Object.entries(userExperimentDefaults).map(([name, bucket]) => [(0, murmurhash3_gc_1.default)(name), 0, bucket, 0, 0, -1, 0, 0]);
}
const guildDefaults = {
    "2026-04_server_theme": { variant: 1, config: { enabled: true, inExperiment: true, gatesApex: false, rollbackEnabled: false } },
};
function getGuildExperiments(guildId) {
    const grants = Config_1.Config.get().client.guildExperiments?.[guildId] ?? {};
    const assignments = [];
    for (const name of new Set([...Object.keys(guildDefaults), ...Object.keys(grants)])) {
        const variant = Number(grants[name] ?? guildDefaults[name]?.variant);
        if (!Number.isInteger(variant) || variant <= 0)
            continue;
        assignments.push(assign(name, variant, guildDefaults[name]?.config));
    }
    return assignments.length ? { evaluation_id: null, assignments } : undefined;
}
//# sourceMappingURL=ApexExperiments.js.map