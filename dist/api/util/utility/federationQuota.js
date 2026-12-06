"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgetQuotaCounts = exports.quotaAdded = exports.newObjectsPerRequest = exports.quotaLimit = void 0;
exports.quotaCount = quotaCount;
exports.assertQuota = assertQuota;
exports.trimInboxEvents = trimInboxEvents;
exports.federationUsage = federationUsage;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const COUNT_TTL = 60_000;
const OUTBOX_LIMIT = 10_000;
const counts = new Map();
const positive = (value, fallback) => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : fallback);
const quotaLimit = (kind) => {
    const limits = util_1.Config.get().federation.limits ?? {};
    return positive({ objects: limits.objectsPerInstance, shadows: limits.shadowsPerInstance, guilds: limits.guildsPerInstance, inboxEvents: limits.inboxEventsPerInstance }[kind], Number.POSITIVE_INFINITY);
};
exports.quotaLimit = quotaLimit;
const newObjectsPerRequest = () => positive(util_1.Config.get().federation.limits?.newObjectsPerRequest, 10_000);
exports.newObjectsPerRequest = newObjectsPerRequest;
const countRows = (kind, instance) => {
    switch (kind) {
        case "objects":
            return database_1.FederatedObject.count({ where: { instance } });
        case "shadows":
            return database_1.User.count({ where: { federated_instance: instance } });
        case "guilds":
            return database_1.Guild.count({ where: { federated_instance: instance } });
        case "inboxEvents":
            return database_1.FederationInboxEvent.count({ where: { sender: instance } });
    }
};
async function quotaCount(kind, instance) {
    const key = `${kind}:${instance}`;
    const cached = counts.get(key);
    if (cached && Date.now() - cached.at < COUNT_TTL)
        return cached.value;
    const value = await countRows(kind, instance);
    if (counts.size > 10_000)
        counts.clear();
    counts.set(key, { at: Date.now(), value });
    return value;
}
const quotaAdded = (kind, instance, amount = 1) => {
    const cached = counts.get(`${kind}:${instance}`);
    if (cached)
        cached.value += amount;
};
exports.quotaAdded = quotaAdded;
const forgetQuotaCounts = () => counts.clear();
exports.forgetQuotaCounts = forgetQuotaCounts;
async function assertQuota(kind, instance, adding = 1) {
    const limit = (0, exports.quotaLimit)(kind);
    if (!Number.isFinite(limit))
        return;
    if ((await quotaCount(kind, instance)) + adding > limit)
        throw new util_1.FederationRequestError("quota_exceeded", `${instance} reached this instance's limit of ${limit} ${kind === "inboxEvents" ? "remembered events" : kind}`, 507);
}
async function trimInboxEvents(sender) {
    const limit = (0, exports.quotaLimit)("inboxEvents");
    if (!Number.isFinite(limit) || (await quotaCount("inboxEvents", sender)) < limit)
        return;
    const oldest = await database_1.FederationInboxEvent.find({
        where: { sender },
        order: { received_at: "ASC" },
        take: Math.max(1, Math.ceil(limit / 10)),
        select: { sender: true, event_id: true },
    });
    if (oldest.length)
        await database_1.FederationInboxEvent.delete({ sender, event_id: (0, typeorm_1.In)(oldest.map((row) => row.event_id)) });
    counts.delete(`inboxEvents:${sender}`);
}
const grouped = async (rows) => new Map((await rows).map((row) => [String(row.instance), Number(row.count)]));
async function federationUsage() {
    const [objects, shadows, guilds, inbox, outbox] = await Promise.all([
        grouped(database_1.FederatedObject.createQueryBuilder("object").select("object.instance", "instance").addSelect("COUNT(*)", "count").groupBy("object.instance").getRawMany()),
        grouped(database_1.User.createQueryBuilder("user")
            .select("user.federated_instance", "instance")
            .addSelect("COUNT(*)", "count")
            .where({ federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) })
            .groupBy("user.federated_instance")
            .getRawMany()),
        grouped(database_1.Guild.createQueryBuilder("guild")
            .select("guild.federated_instance", "instance")
            .addSelect("COUNT(*)", "count")
            .where({ federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) })
            .groupBy("guild.federated_instance")
            .getRawMany()),
        grouped(database_1.FederationInboxEvent.createQueryBuilder("event").select("event.sender", "instance").addSelect("COUNT(*)", "count").groupBy("event.sender").getRawMany()),
        grouped(database_1.FederationOutboxEvent.createQueryBuilder("event").select("event.instance", "instance").addSelect("COUNT(*)", "count").groupBy("event.instance").getRawMany()),
    ]);
    const tables = { objects, shadows, guilds, inbox_events: inbox, outbox_events: outbox };
    const instances = [...new Set(Object.values(tables).flatMap((table) => [...table.keys()]))].sort();
    const limit = (kind) => (Number.isFinite((0, exports.quotaLimit)(kind)) ? (0, exports.quotaLimit)(kind) : null);
    return {
        limits: {
            objects: limit("objects"),
            shadows: limit("shadows"),
            guilds: limit("guilds"),
            inbox_events: limit("inboxEvents"),
            outbox_events: OUTBOX_LIMIT,
            new_objects_per_request: (0, exports.newObjectsPerRequest)(),
        },
        instances: instances.map((instance) => ({ instance, ...Object.fromEntries(Object.entries(tables).map(([key, table]) => [key, table.get(instance) ?? 0])) })),
    };
}
//# sourceMappingURL=federationQuota.js.map