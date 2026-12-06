"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildInsights = exports.LEAVER_TENURE_LABELS = exports.InsightsInterval = void 0;
const Sql_1 = require("@spacebar/database/Sql");
const HTTPError_1 = require("lambert-server/HTTPError");
const Snowflake_1 = require("@spacebar/util/util/Snowflake");
const Database_1 = require("../Database");
const ProcessLifecycle_1 = require("../../util/util/ProcessLifecycle");
const DAY = 86_400_000;
const ACTIVITY_KEEP_DAYS = 120;
const MAX_RANGE_DAYS = 120;
const VISITED = 1;
const VOICE = 2;
const ROLLUP_EVERY = 3_600_000;
const REPORT_CACHE_MS = 30_000;
const MAX_REPORT_CACHE_ENTRIES = 128;
const MAX_PENDING_REPORTS = 8;
exports.InsightsInterval = { HOURLY: 0, DAILY: 1, WEEKLY: 2, MONTHLY: 3 };
exports.LEAVER_TENURE_LABELS = ["Under 1 day", "1 to 7 days", "7 to 30 days", "30 to 90 days", "Over 90 days"];
const TENURE_LIMIT_DAYS = [1, 7, 30, 90];
const DISTINCT_METRICS = ["visitors", "communicators", "voice_users", "new_communicators"];
const MAX_MERGED_METRICS = ["joins", "joins_source", "joins_invite"];
const db = () => (0, Database_1.getDatabase)();
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const dayStart = (day) => Date.parse(`${day}T00:00:00.000Z`);
const addDays = (day, days) => dayOf(dayStart(day) + days * DAY);
const snowflakeAt = (ms) => (BigInt(Math.max(0, ms - Snowflake_1.Snowflake.EPOCH)) << 22n).toString();
const put = (metrics, metric, key, value, merge = "sum") => {
    const bucket = (metrics[metric] ??= {});
    const previous = bucket[key];
    if (previous === undefined || merge === "set")
        bucket[key] = value;
    else
        bucket[key] = merge === "max" ? Math.max(previous, value) : previous + value;
};
const report = (scope) => (error) => console.error(`[Insights] ${scope} failed`, error);
const seen = { day: "", keys: new Set() };
const cache = new Map();
let rollingUp;
let rollupTimer;
let stopping = false;
class GuildInsights {
    static day = dayOf;
    static async increment(guildId, entries) {
        const rows = entries.filter(([, , amount]) => amount > 0);
        if (!rows.length)
            return;
        const today = dayOf(Date.now());
        await db().query(`INSERT INTO "guild_insights_daily" ("guild_id", "day", "metric", "key", "value")
            SELECT CAST($1 AS bigint), "day", "metric", "key", "value" FROM ${(0, Sql_1.sqlZipArrays)([
            { parameter: "$2", type: "date", name: "day" },
            { parameter: "$3", type: "varchar", name: "metric" },
            { parameter: "$4", type: "varchar", name: "key" },
            { parameter: "$5", type: "bigint", name: "value" },
        ])} WHERE true
            ON CONFLICT ("guild_id", "day", "metric", "key") DO UPDATE SET "value" = "guild_insights_daily"."value" + EXCLUDED."value"`, [guildId, rows.map(([, , , day]) => day ?? today), rows.map(([metric]) => metric), rows.map(([, key]) => key), rows.map(([, , amount]) => Math.round(amount))]);
    }
    static recordJoin(guildId, source) {
        const entries = [
            ["joins", "", 1],
            ["joins_source", `${source?.join_source_type ?? 0}`, 1],
        ];
        if (source?.source_invite_code)
            entries.push(["joins_invite", source.source_invite_code, 1]);
        GuildInsights.increment(guildId, entries).catch(report("join counter"));
    }
    static recordLeave(guildId, ...joinedAt) {
        const counts = new Map();
        for (const joined of joinedAt) {
            const days = joined ? (Date.now() - new Date(joined).getTime()) / DAY : Infinity;
            const bucket = TENURE_LIMIT_DAYS.findIndex((limit) => days < limit);
            const key = `${bucket === -1 ? TENURE_LIMIT_DAYS.length : bucket}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        GuildInsights.increment(guildId, [...counts].map(([key, amount]) => ["leaves", key, amount])).catch(report("leave counter"));
    }
    static async markActivity(channelId, userId, kinds) {
        await db().query(`INSERT INTO "guild_insights_activity" ("guild_id", "day", "channel_id", "user_id", "kinds")
            SELECT "guild_id", DATE($3), "id", CAST($2 AS bigint), $4 FROM "channels" WHERE "id" = CAST($1 AS bigint) AND "guild_id" IS NOT NULL
            ON CONFLICT ("guild_id", "day", "channel_id", "user_id") DO UPDATE SET "kinds" = "guild_insights_activity"."kinds" | EXCLUDED."kinds"`, [channelId, userId, dayOf(Date.now()), kinds]);
    }
    static visit(channelId, userId) {
        const today = dayOf(Date.now());
        if (seen.day !== today || seen.keys.size > 250_000) {
            seen.day = today;
            seen.keys.clear();
        }
        const key = `${channelId}:${userId}`;
        if (seen.keys.has(key))
            return;
        seen.keys.add(key);
        GuildInsights.markActivity(channelId, userId, VISITED).catch((error) => {
            seen.keys.delete(key);
            report("visit")(error);
        });
    }
    static voiceJoined(guildId, channelId, userId) {
        if (!guildId)
            return;
        GuildInsights.markActivity(channelId, userId, VISITED | VOICE).catch(report("voice join"));
    }
    static voiceLeft(guildId, channelId, connectedAt) {
        if (!guildId || !connectedAt)
            return;
        const entries = [];
        const end = Date.now();
        for (let from = connectedAt * 1000; from < end;) {
            const day = dayOf(from);
            const until = Math.min(end, dayStart(day) + DAY);
            const seconds = (until - from) / 1000;
            entries.push(["voice_seconds", "", seconds, day], ["voice_seconds", channelId, seconds, day]);
            from = until;
        }
        GuildInsights.increment(guildId, entries).catch(report("voice time"));
    }
    static async computeRange(startDay, endDay, guildId) {
        const result = new Map();
        const of = (id) => result.get(id) ?? result.set(id, {}).get(id);
        const startMs = dayStart(startDay);
        const endMs = dayStart(endDay);
        const guildFilter = (column, index) => (guildId ? `AND ${column} = CAST($${index} AS bigint)` : "");
        const params = [startDay, endDay, snowflakeAt(startMs), snowflakeAt(endMs), ...(guildId ? [guildId] : [])];
        const usage = await db().query(`WITH "used" AS (
                SELECT "guild_id", "channel_id", "user_id", ("kinds" & ${VOICE}) <> 0 AS "voice", false AS "sent"
                FROM "guild_insights_activity" WHERE "day" >= DATE($1) AND "day" < DATE($2) ${guildFilter(`"guild_id"`, 5)}
                UNION ALL
                SELECT "guild_id", "channel_id", "author_id", false, true
                FROM "messages" WHERE "id" >= CAST($3 AS bigint) AND "id" < CAST($4 AS bigint) AND "guild_id" IS NOT NULL ${guildFilter(`"guild_id"`, 5)}
            )
            SELECT CAST("guild_id" AS text) AS "guild_id", CAST("channel_id" AS text) AS "channel_id",
                count(*) FILTER (WHERE "sent") AS "messages",
                count(DISTINCT "user_id") AS "visitors",
                count(DISTINCT "user_id") FILTER (WHERE "sent" OR "voice") AS "communicators",
                count(DISTINCT "user_id") FILTER (WHERE "voice") AS "voice_users"
            FROM "used" ${(0, Sql_1.isSqlite)()
            ? `GROUP BY "guild_id", "channel_id"
                UNION ALL SELECT CAST("guild_id" AS text), NULL,
                count(*) FILTER (WHERE "sent"), count(DISTINCT "user_id"),
                count(DISTINCT "user_id") FILTER (WHERE "sent" OR "voice"), count(DISTINCT "user_id") FILTER (WHERE "voice")
                FROM "used" GROUP BY "guild_id"`
            : `GROUP BY GROUPING SETS (("guild_id", "channel_id"), ("guild_id"))`}`, params);
        for (const row of usage) {
            const metrics = of(row.guild_id);
            const key = row.channel_id ?? "";
            put(metrics, "messages", key, Number(row.messages), "set");
            put(metrics, "visitors", key, Number(row.visitors), "set");
            put(metrics, "communicators", key, Number(row.communicators), "set");
            put(metrics, "voice_users", key, Number(row.voice_users), "set");
        }
        const startDate = new Date(startMs);
        const endDate = new Date(endMs);
        const fresh = await db().query(`SELECT CAST("used"."guild_id" AS text) AS "guild_id", count(DISTINCT "used"."user_id") AS "count" FROM (
                SELECT "guild_id", "user_id" FROM "guild_insights_activity" WHERE "day" >= DATE($1) AND "day" < DATE($2) AND ("kinds" & ${VOICE}) <> 0 ${guildFilter(`"guild_id"`, 7)}
                UNION ALL
                SELECT "guild_id", "author_id" FROM "messages" WHERE "id" >= CAST($3 AS bigint) AND "id" < CAST($4 AS bigint) AND "guild_id" IS NOT NULL ${guildFilter(`"guild_id"`, 7)}
            ) AS "used"
            JOIN "members" ON "members"."guild_id" = "used"."guild_id" AND "members"."id" = "used"."user_id"
            WHERE "members"."joined_at" >= $5 AND "members"."joined_at" < $6
            GROUP BY "used"."guild_id"`, [startDay, endDay, snowflakeAt(startMs), snowflakeAt(endMs), startDate, endDate, ...(guildId ? [guildId] : [])]);
        for (const row of fresh)
            put(of(row.guild_id), "new_communicators", "", Number(row.count), "set");
        const joins = await db().query((0, Sql_1.isSqlite)()
            ? `WITH joined AS (SELECT * FROM members WHERE joined_at >= $1 AND joined_at < $2 ${guildFilter("guild_id", 3)})
                SELECT CAST(guild_id AS text) AS guild_id, NULL AS source, NULL AS code, 1 AS by_source, 1 AS by_code, count(*) AS count FROM joined GROUP BY guild_id
                UNION ALL SELECT CAST(guild_id AS text), join_source_type, NULL, 0, 1, count(*) FROM joined GROUP BY guild_id, join_source_type
                UNION ALL SELECT CAST(guild_id AS text), NULL, source_invite_code, 1, 0, count(*) FROM joined GROUP BY guild_id, source_invite_code`
            : `SELECT CAST("guild_id" AS text) AS "guild_id", "join_source_type" AS "source", "source_invite_code" AS "code",
                GROUPING("join_source_type") AS "by_source", GROUPING("source_invite_code") AS "by_code", count(*) AS "count"
            FROM "members" WHERE "joined_at" >= $1 AND "joined_at" < $2 ${guildFilter(`"guild_id"`, 3)}
            GROUP BY GROUPING SETS (("guild_id"), ("guild_id", "join_source_type"), ("guild_id", "source_invite_code"))`, [startDate, endDate, ...(guildId ? [guildId] : [])]);
        for (const row of joins) {
            const metrics = of(row.guild_id);
            const count = Number(row.count);
            if (row.by_source && row.by_code)
                put(metrics, "joins", "", count, "max");
            else if (!row.by_source)
                put(metrics, "joins_source", `${row.source ?? 0}`, count, "sum");
            else if (row.code)
                put(metrics, "joins_invite", row.code, count, "max");
        }
        return result;
    }
    static async membership(day, guildId) {
        const rows = await db().query(`SELECT CAST("guilds"."id" AS text) AS "guild_id",
                (SELECT count(*) FROM "members" WHERE "members"."guild_id" = "guilds"."id" AND "members"."joined_at" < $1)
                + (SELECT coalesce(sum("value"), 0) FROM "guild_insights_daily" AS "daily" WHERE "daily"."guild_id" = "guilds"."id" AND "daily"."metric" = 'leaves' AND "daily"."day" > DATE($2)) AS "count"
            FROM "guilds" ${guildId ? `WHERE "guilds"."id" = CAST($3 AS bigint)` : ""}`, [new Date(dayStart(day) + DAY), day, ...(guildId ? [guildId] : [])]);
        return new Map(rows.map((row) => [row.guild_id, Number(row.count)]));
    }
    static async retained(cohortDay, guildId) {
        const rows = await db().query(`SELECT CAST("guild_id" AS text) AS "guild_id", count(*) AS "count" FROM "members" WHERE "joined_at" >= $1 AND "joined_at" < $2 ${guildId ? `AND "guild_id" = CAST($3 AS bigint)` : ""} GROUP BY "guild_id"`, [new Date(dayStart(cohortDay)).toISOString(), new Date(dayStart(cohortDay) + DAY).toISOString(), ...(guildId ? [guildId] : [])]);
        return new Map(rows.map((row) => [row.guild_id, Number(row.count)]));
    }
    static async retainedByDay(guildId, startDay, endDay) {
        const rows = await db().query(`SELECT ${(0, Sql_1.sqlDayString)('"cohort"."day"')} AS "day", "cohort"."count" FROM (
                SELECT DATE("joined_at") AS "day", count(*) AS "count" FROM "members"
                WHERE "guild_id" = CAST($1 AS bigint) AND "joined_at" >= $2 AND "joined_at" < $3
                GROUP BY DATE("joined_at")
            ) AS "cohort"`, [guildId, new Date(dayStart(startDay)).toISOString(), new Date(dayStart(endDay)).toISOString()]);
        return new Map(rows.map((row) => [row.day, Number(row.count)]));
    }
    static async write(rows, executor = db()) {
        for (let i = 0; i < rows.length; i += 5000) {
            const batch = rows.slice(i, i + 5000);
            await executor.query(`INSERT INTO "guild_insights_daily" ("guild_id", "day", "metric", "key", "value")
                SELECT * FROM ${(0, Sql_1.sqlZipArrays)([
                { parameter: "$1", type: "bigint", name: "guild_id" },
                { parameter: "$2", type: "date", name: "day" },
                { parameter: "$3", type: "varchar", name: "metric" },
                { parameter: "$4", type: "varchar", name: "key" },
                { parameter: "$5", type: "bigint", name: "value" },
            ])} WHERE true
                ON CONFLICT ("guild_id", "day", "metric", "key") DO UPDATE SET "value" = CASE WHEN EXCLUDED."metric" IN (${MAX_MERGED_METRICS.map((m) => `'${m}'`).join(", ")}) THEN ${(0, Sql_1.sqlGreatest)('"guild_insights_daily"."value"', 'EXCLUDED."value"')} ELSE EXCLUDED."value" END`, [batch.map((r) => r.guild_id), batch.map((r) => r.day), batch.map((r) => r.metric), batch.map((r) => r.key), batch.map((r) => r.value)]);
        }
    }
    static async rollup(day) {
        const complete = await db().query(`SELECT 1 FROM "guild_insights_rollups" WHERE "day" = DATE($1)`, [day]);
        if (complete.length)
            return false;
        const rows = [];
        const computed = await GuildInsights.computeRange(day, addDays(day, 1));
        for (const [guild_id, metrics] of computed)
            for (const [metric, keys] of Object.entries(metrics))
                for (const [key, value] of Object.entries(keys))
                    if (value > 0)
                        rows.push({ guild_id, day, metric, key, value });
        for (const [guild_id, value] of await GuildInsights.membership(day))
            if (value > 0)
                rows.push({ guild_id, day, metric: "members", key: "", value });
        const cohort = addDays(day, -7);
        const retained = await GuildInsights.retained(cohort);
        const cohortJoins = await db().query(`SELECT CAST("guild_id" AS text) AS "guild_id" FROM "guild_insights_daily" WHERE "day" = DATE($1) AND "metric" = 'joins' AND "key" = '' AND "value" > 0`, [cohort]);
        for (const { guild_id } of cohortJoins)
            if (!retained.has(guild_id))
                retained.set(guild_id, 0);
        for (const [guild_id, value] of retained)
            rows.push({ guild_id, day: cohort, metric: "retained", key: "", value });
        return db().transaction(async (manager) => {
            const claimed = await manager.query(`INSERT INTO "guild_insights_rollups" ("day") VALUES (DATE($1)) ON CONFLICT DO NOTHING RETURNING "day"`, [day]);
            if (!claimed.length)
                return false;
            await GuildInsights.write(rows, manager);
            return true;
        });
    }
    static rollupPending() {
        if (rollingUp)
            return rollingUp;
        if (stopping)
            return Promise.resolve(0);
        rollingUp = GuildInsights.rollupPendingOnce().finally(() => {
            rollingUp = undefined;
        });
        return rollingUp;
    }
    static async rollupPendingOnce() {
        const today = dayOf(Date.now());
        const first = addDays(today, -MAX_RANGE_DAYS);
        const done = await db().query(`SELECT ${(0, Sql_1.sqlDayString)('"day"')} AS "day" FROM "guild_insights_rollups" WHERE "day" >= DATE($1)`, [first]);
        const doneDays = new Set(done.map((row) => row.day));
        let rolled = 0;
        for (let day = first; day < today; day = addDays(day, 1)) {
            if (stopping)
                break;
            if (!doneDays.has(day) && (await GuildInsights.rollup(day)))
                rolled++;
        }
        await db().query(`DELETE FROM "guild_insights_activity" WHERE "day" < DATE($1)`, [addDays(today, -ACTIVITY_KEEP_DAYS)]);
        if (rolled)
            console.log(`[Insights] rolled up ${rolled} day${rolled === 1 ? "" : "s"}`);
        return rolled;
    }
    static startRollups() {
        if (rollupTimer || stopping)
            return rollupTimer;
        const run = () => void GuildInsights.rollupPending().catch(report("rollup"));
        const initial = setTimeout(run, 15_000).unref();
        rollupTimer = setInterval(run, ROLLUP_EVERY).unref();
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
            stopping = true;
            clearTimeout(initial);
            clearInterval(rollupTimer);
            await Promise.allSettled([...(rollingUp ? [rollingUp] : []), ...Array.from(cache.values(), ({ value }) => value)]);
        });
        return rollupTimer;
    }
    static async daily(guildId, startDay, endDay) {
        const days = new Map();
        for (let day = startDay; day <= endDay; day = addDays(day, 1))
            days.set(day, {});
        const stored = await db().query(`SELECT ${(0, Sql_1.sqlDayString)('"day"')} AS "day", "metric", "key", CAST("value" AS double precision) AS "value" FROM "guild_insights_daily" WHERE "guild_id" = CAST($1 AS bigint) AND "day" >= DATE($2) AND "day" <= DATE($3)`, [guildId, startDay, endDay]);
        for (const row of stored)
            put(days.get(row.day), row.metric, row.key, Number(row.value), "set");
        const rolled = await db().query(`SELECT ${(0, Sql_1.sqlDayString)('"day"')} AS "day" FROM "guild_insights_rollups" WHERE "day" >= DATE($1) AND "day" <= DATE($2)`, [
            startDay,
            endDay,
        ]);
        const rolledDays = new Set(rolled.map((row) => row.day));
        const now = Date.now();
        const today = dayOf(now);
        const openSessions = await db().query(`SELECT CAST("channel_id" AS text) AS "channel_id", CAST("connected_at" AS text) AS "connected_at" FROM "voice_states" WHERE "guild_id" = CAST($1 AS bigint) AND "channel_id" IS NOT NULL AND "connected_at" IS NOT NULL`, [guildId]);
        const retentionDays = [];
        for (const [day, metrics] of days) {
            if (day > today)
                continue;
            if (!rolledDays.has(day) && day >= addDays(today, -2)) {
                const live = (await GuildInsights.computeRange(day, addDays(day, 1), guildId)).get(guildId) ?? {};
                for (const [metric, keys] of Object.entries(live))
                    for (const [key, value] of Object.entries(keys))
                        put(metrics, metric, key, value, MAX_MERGED_METRICS.includes(metric) ? "max" : "set");
                const members = (await GuildInsights.membership(day, guildId)).get(guildId);
                if (members)
                    put(metrics, "members", "", members, "set");
            }
            const from = dayStart(day);
            const until = Math.min(now, from + DAY);
            for (const session of openSessions) {
                const seconds = (until - Math.max(from, Number(session.connected_at) * 1000)) / 1000;
                if (seconds <= 0)
                    continue;
                put(metrics, "voice_seconds", "", seconds);
                put(metrics, "voice_seconds", session.channel_id, seconds);
            }
            if (metrics.retained === undefined && day <= addDays(today, -8) && (metrics.joins?.[""] ?? 0) > 0)
                retentionDays.push(day);
        }
        if (retentionDays.length) {
            const retained = await GuildInsights.retainedByDay(guildId, retentionDays[0], addDays(retentionDays[retentionDays.length - 1], 1));
            for (const day of retentionDays)
                put(days.get(day), "retained", "", retained.get(day) ?? 0, "set");
        }
        return days;
    }
    static bucketOf(day, interval) {
        if (interval === exports.InsightsInterval.WEEKLY)
            return addDays(day, -new Date(dayStart(day)).getUTCDay());
        if (interval === exports.InsightsInterval.MONTHLY)
            return `${day.slice(0, 8)}01`;
        return day;
    }
    static report(guildId, start, end, interval) {
        if (stopping)
            throw new HTTPError_1.HTTPError("Insights are stopping", 503);
        const now = Date.now();
        const endMs = Math.min(end && !Number.isNaN(end.getTime()) ? end.getTime() : now, now);
        const startMs = Math.max(start && !Number.isNaN(start.getTime()) ? start.getTime() : endMs - 30 * DAY, endMs - MAX_RANGE_DAYS * DAY);
        const startDay = dayOf(Math.min(startMs, endMs));
        const endDay = dayOf(endMs);
        const key = `${guildId}:${startDay}:${endDay}:${interval}`;
        for (const [k, entry] of cache)
            if (now - entry.at > REPORT_CACHE_MS)
                cache.delete(k);
        const hit = cache.get(key);
        if (hit)
            return hit.value;
        if ([...cache.values()].filter((entry) => entry.at === Infinity).length >= MAX_PENDING_REPORTS)
            throw new HTTPError_1.HTTPError("Insights reports are busy; try again shortly", 503);
        if (cache.size >= MAX_REPORT_CACHE_ENTRIES) {
            const completed = [...cache].find(([, entry]) => entry.at !== Infinity);
            if (!completed)
                throw new HTTPError_1.HTTPError("Insights reports are busy; try again shortly", 503);
            cache.delete(completed[0]);
        }
        const value = GuildInsights.buildReport(guildId, startDay, endDay, interval);
        const entry = { at: Infinity, value };
        cache.set(key, entry);
        void value.then(() => {
            if (cache.get(key) === entry)
                entry.at = Date.now();
        }, () => {
            if (cache.get(key) === entry)
                cache.delete(key);
        });
        return value;
    }
    static async buildReport(guildId, startDay, endDay, interval) {
        const days = await GuildInsights.daily(guildId, startDay, endDay);
        const buckets = new Map();
        for (const [day, metrics] of days) {
            const start = GuildInsights.bucketOf(day, interval);
            const bucket = buckets.get(start) ?? buckets.set(start, { start, end: day, metrics: {}, retainedJoins: 0 }).get(start);
            bucket.end = day;
            for (const [metric, keys] of Object.entries(metrics)) {
                if (metric === "members")
                    continue;
                for (const [key, value] of Object.entries(keys))
                    put(bucket.metrics, metric, key, value);
            }
            if (metrics.members?.[""] !== undefined)
                put(bucket.metrics, "members", "", metrics.members[""], "set");
            if (metrics.retained?.[""] !== undefined)
                bucket.retainedJoins += metrics.joins?.[""] ?? 0;
        }
        for (const bucket of buckets.values()) {
            if (bucket.metrics.retained)
                put(bucket.metrics, "retained_joins", "", bucket.retainedJoins, "set");
            if (interval !== exports.InsightsInterval.WEEKLY && interval !== exports.InsightsInterval.MONTHLY)
                continue;
            const distinct = (await GuildInsights.computeRange(bucket.start < startDay ? startDay : bucket.start, addDays(bucket.end, 1), guildId)).get(guildId) ?? {};
            for (const metric of DISTINCT_METRICS)
                bucket.metrics[metric] = { ...(distinct[metric] ?? {}) };
        }
        return [...buckets.values()].map(({ start, end, metrics }) => ({ start, end, metrics })).sort((a, b) => (a.start < b.start ? 1 : -1));
    }
}
exports.GuildInsights = GuildInsights;
//# sourceMappingURL=GuildInsights.js.map