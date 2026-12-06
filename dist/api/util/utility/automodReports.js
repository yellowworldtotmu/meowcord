"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FEDERATED_AUTOMOD_REPORT = void 0;
exports.reportToHomeInstance = reportToHomeInstance;
exports.receiveAutomodReport = receiveAutomodReport;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
exports.FEDERATED_AUTOMOD_REPORT = "federated_automod";
const SENT_COOLDOWN = 60 * 60 * 1000;
const sent = new Map();
const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
async function reportToHomeInstance(user, entry) {
    const instance = user.federated_instance;
    if (!instance || !util_1.Config.get().automod.federation.reportToHome || !util_1.Config.get().federation.enabled)
        return false;
    const key = `${user.id}:${entry.rule}`;
    const now = Date.now();
    for (const [stored, at] of sent)
        if (now - at > SENT_COOLDOWN)
            sent.delete(stored);
    if (sent.has(key))
        return false;
    sent.set(key, now);
    const { canonicalOf } = await import("./federationIds.js");
    const { signedFetch } = await import("./federationNetwork.js");
    const canonical = await canonicalOf(user.id);
    if ((0, util_1.parseCanonicalId)(canonical)?.instance !== instance)
        return false;
    const payload = {
        user_id: canonical,
        rule: entry.rule,
        action: entry.action,
        excerpt: entry.excerpt?.slice(0, 500),
        detail: entry.detail?.slice(0, 200),
        guild_name: entry.guild_name?.slice(0, 100) ?? null,
        created_at: new Date(now).toISOString(),
    };
    const response = await signedFetch(instance, "POST", "/federation/v2/reports", payload, 10_000);
    if (response.status >= 300)
        throw new Error(`${instance} answered ${response.status} to an automod report`);
    return true;
}
async function receiveAutomodReport(sender, own, body) {
    const config = util_1.Config.get().automod.federation;
    if (!config.acceptReports)
        throw new util_1.FederationRequestError("not_accepted", "This instance doesn't take automod reports", 403);
    const parsed = typeof body.user_id === "string" ? (0, util_1.parseCanonicalId)(body.user_id) : null;
    if (!parsed || parsed.instance !== own)
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    const user = await database_1.User.findOne({ where: { id: parsed.id }, select: { id: true, username: true, federated_instance: true, deleted: true } });
    if (!user || user.federated_instance || user.deleted)
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    const rule = text(body.rule, 64).replace(/[^\w-]/g, "");
    const action = text(body.action, 32).replace(/[^\w-]/g, "");
    if (!rule || !action)
        throw new util_1.FederationRequestError("bad_request", "A report needs a rule and an action", 400);
    const limit = await database_1.RateLimit.hit(`automod-reports:${sender}`, sender, Math.max(1, config.reportsPerHourPerInstance), 60 * 60);
    if (limit.hits > Math.max(1, config.reportsPerHourPerInstance))
        throw new util_1.FederationRequestError("rate_limited", "Too many automod reports from this instance", 429);
    const open = await database_1.Report.find({
        where: { type: exports.FEDERATED_AUTOMOD_REPORT, reported_user_id: user.id, status: "open", created_at: (0, typeorm_1.MoreThan)(new Date(Date.now() - 24 * 60 * 60 * 1000)) },
        select: { id: true, elements: true },
    });
    const same = open.find((report) => report.elements?.instance === sender && report.elements?.rule === rule);
    if (same)
        return { id: same.id, duplicate: true };
    const excerpt = text(body.excerpt, 500);
    const detail = text(body.detail, 200);
    const guildName = text(body.guild_name, 100);
    const report = await database_1.Report.create({
        id: util_1.Snowflake.generate(),
        type: exports.FEDERATED_AUTOMOD_REPORT,
        status: "open",
        reporter_id: null,
        reported_user_id: user.id,
        reason: `Automod on ${sender}: ${rule.replace(/_/g, " ")}, ${action.replace(/_/g, " ")}`,
        breadcrumbs: [],
        elements: { instance: sender, rule, action, ...(detail && { detail }), ...(guildName && { guild_name: guildName }) },
        snapshot: {
            author_id: user.id,
            content: excerpt,
            name: sender,
            sent_at: text(body.created_at, 40) || new Date().toISOString(),
            ...(guildName && { guild_name: guildName }),
        },
    }).save();
    return { id: report.id, duplicate: false };
}
//# sourceMappingURL=automodReports.js.map