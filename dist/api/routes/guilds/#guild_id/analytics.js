"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const VOICE_TYPES = [schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE];
const JOIN_SOURCES = {
    "1": "bot_joins",
    "2": "integration_joins",
    "3": "discovery_joins",
    "4": "hubs_joins",
    "5": "invites",
    "6": "vanity_joins",
};
const value = (bucket, metric, key = "") => bucket.metrics[metric]?.[key] ?? 0;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 10_000) / 100 : null);
const stamp = (bucket) => {
    const iso = `${bucket.start}T00:00:00.000Z`;
    return { day_pt: iso, interval_start_timestamp: iso };
};
const channelRows = async ({ guildId, buckets }, voice) => {
    const ids = new Set(buckets.flatMap((bucket) => Object.keys({
        ...bucket.metrics.messages,
        ...bucket.metrics.visitors,
        ...bucket.metrics.voice_seconds,
    }).filter(Boolean)));
    const channels = ids.size
        ? await database_1.Channel.find({
            where: { guild_id: guildId, id: (0, typeorm_1.In)([...ids]) },
            select: { id: true, name: true, type: true },
        })
        : [];
    return buckets.flatMap((bucket) => channels
        .filter((channel) => VOICE_TYPES.includes(channel.type) === voice)
        .map((channel) => {
        const participators = value(bucket, voice ? "voice_users" : "visitors", channel.id);
        const communicators = value(bucket, "communicators", channel.id);
        return {
            ...stamp(bucket),
            channel_id: channel.id,
            channel_name: channel.name,
            participators,
            communicators,
            messages_sent: value(bucket, "messages", channel.id),
            speaking_minutes: Math.round(value(bucket, "voice_seconds", channel.id) / 60),
            pct_participated_in_channel: pct(participators, value(bucket, "visitors")),
            pct_communicated_in_channel: pct(communicators, value(bucket, "communicators")),
        };
    })
        .filter((row) => row.participators || row.messages_sent || row.speaking_minutes));
};
const engagement = ({ buckets }) => buckets.map((bucket) => {
    const communicators = value(bucket, "communicators");
    const messages = value(bucket, "messages");
    return {
        ...stamp(bucket),
        visitors: value(bucket, "visitors"),
        communicators,
        pct_communicators: pct(communicators, value(bucket, "visitors")),
        messages,
        messages_per_communicator: communicators ? Math.round((messages / communicators) * 100) / 100 : 0,
        speaking_minutes: Math.round(value(bucket, "voice_seconds") / 60),
        voice_users: value(bucket, "voice_users"),
    };
});
const reports = {
    "/overview": engagement,
    "/engagement/overview": engagement,
    "/engagement/base": engagement,
    "/engagement/text-channels": (context) => channelRows(context, false),
    "/engagement/voice-channels": (context) => channelRows(context, true),
    "/growth-activation/overview": ({ buckets }) => buckets.map((bucket) => ({
        ...stamp(bucket),
        new_members: value(bucket, "joins"),
        new_communicators: value(bucket, "new_communicators"),
    })),
    "/growth-activation/joins": ({ buckets }) => buckets.map((bucket) => ({ ...stamp(bucket), joins: value(bucket, "joins") })),
    "/growth-activation/leavers": ({ buckets }) => buckets.flatMap((bucket) => database_1.LEAVER_TENURE_LABELS.map((label, index) => ({
        ...stamp(bucket),
        days_in_guild: label,
        leavers: value(bucket, "leaves", `${index}`),
    })).filter((row) => row.leavers)),
    "/growth-activation/joins-by-source": ({ buckets }) => buckets.map((bucket) => {
        const row = {
            ...stamp(bucket),
            discovery_joins: 0,
            invites: 0,
            vanity_joins: 0,
            hubs_joins: 0,
            bot_joins: 0,
            integration_joins: 0,
            other_joins: 0,
        };
        let counted = 0;
        for (const [source, count] of Object.entries(bucket.metrics.joins_source ?? {})) {
            const field = JOIN_SOURCES[source] ?? "other_joins";
            row[field] = row[field] + count;
            counted += count;
        }
        const total = Math.max(value(bucket, "joins"), counted);
        row.other_joins = row.other_joins + total - counted;
        row.total_joins = total;
        return row;
    }),
    "/growth-activation/joins-by-invite-link": ({ buckets }) => buckets.flatMap((bucket) => Object.entries(bucket.metrics.joins_invite ?? {})
        .filter(([, joins]) => joins > 0)
        .sort(([, a], [, b]) => b - a)
        .map(([invite_link, joins]) => ({ ...stamp(bucket), invite_link, joins }))),
    "/growth-activation/activation": ({ buckets }) => buckets.map((bucket) => ({
        ...stamp(bucket),
        new_members: value(bucket, "joins"),
        pct_communicated: pct(value(bucket, "new_communicators"), value(bucket, "joins")),
    })),
    "/growth-activation/retention": ({ buckets }) => buckets.map((bucket) => {
        const cohort = value(bucket, "retained_joins");
        const row = {
            ...stamp(bucket),
            new_members: value(bucket, "joins"),
        };
        if (bucket.metrics.retained && cohort > 0)
            row.pct_retained = pct(value(bucket, "retained"), cohort);
        return row;
    }),
    "/growth-activation/membership": ({ buckets }) => buckets.filter((bucket) => bucket.metrics.members).map((bucket) => ({ ...stamp(bucket), total_membership: value(bucket, "members") })),
};
for (const [path, build] of Object.entries(reports))
    router.get(path, (0, middlewares_1.route)({ permission: "VIEW_GUILD_INSIGHTS" }), async (req, res) => {
        const { guild_id } = req.params;
        const date = (input) => (typeof input === "string" && input ? new Date(input) : null);
        const interval = Number(req.query.interval ?? database_1.InsightsInterval.DAILY);
        const buckets = await database_1.GuildInsights.report(guild_id, date(req.query.start), date(req.query.end), Number.isNaN(interval) ? database_1.InsightsInterval.DAILY : interval);
        res.json(await build({ guildId: guild_id, buckets }));
    });
exports.default = router;
//# sourceMappingURL=analytics.js.map