"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runDiscoveryIndex = exports.reindexDiscoverySoon = exports.guildDiscoveryTerms = exports.DISCOVERY_MAX_LIMIT = exports.discoveryMetadataResponse = exports.discoveryMetadata = void 0;
exports.discoveryPage = discoveryPage;
exports.discoveryCategories = discoveryCategories;
exports.hiddenDiscoveryGuildIds = hiddenDiscoveryGuildIds;
exports.toDiscoveryList = toDiscoveryList;
exports.searchLocalDiscovery = searchLocalDiscovery;
exports.localDiscoveryCategoryCounts = localDiscoveryCategoryCounts;
exports.indexDiscoveryGuild = indexDiscoveryGuild;
exports.reindexDiscovery = reindexDiscovery;
exports.startDiscoveryIndexer = startDiscoveryIndexer;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const util_1 = require("@spacebar/util");
const discoveryMetadata = (guild) => ({
    primary_category_id: guild.discovery_metadata?.primary_category_id ?? guild.primary_category_id ?? 0,
    keywords: guild.discovery_metadata?.keywords ?? null,
    emoji_discoverability_enabled: guild.discovery_metadata?.emoji_discoverability_enabled ?? true,
    partner_actioned_timestamp: null,
    partner_application_timestamp: null,
    is_published: guild.features.includes("DISCOVERABLE"),
    reasons_to_join: guild.discovery_metadata?.reasons_to_join ?? [],
    social_links: guild.discovery_metadata?.social_links ?? null,
    about: guild.discovery_metadata?.about ?? null,
    category_ids: guild.discovery_metadata?.category_ids ?? [],
});
exports.discoveryMetadata = discoveryMetadata;
const discoveryMetadataResponse = (guild) => ({ guild_id: guild.id, ...(0, exports.discoveryMetadata)(guild) });
exports.discoveryMetadataResponse = discoveryMetadataResponse;
exports.DISCOVERY_MAX_LIMIT = 48;
const REINDEX_BATCH = 500;
const REINDEX_INTERVAL = 10 * 60 * 1000;
function discoveryPage(query, defaultLimit = util_1.Config.get().guild.discovery.limit || 24) {
    const offset = Math.min(Math.max(Math.floor(Number(query.offset ?? util_1.Config.get().guild.discovery.offset)) || 0, 0), 10_000);
    const limit = Math.min(Math.max(Math.floor(Number(query.limit ?? defaultLimit)) || defaultLimit, 1), exports.DISCOVERY_MAX_LIMIT);
    return { offset, limit };
}
function discoveryCategories(raw) {
    return (0, util_1.discoveryCategoryIds)((Array.isArray(raw) ? raw : [raw]).flatMap((value) => String(value ?? "")
        .split(",")
        .filter((part) => part.trim() !== "")));
}
async function hiddenDiscoveryGuildIds(userId) {
    if (!util_1.Config.get().guild.discovery.hideJoinedGuilds)
        return [];
    return (await database_1.Member.find({ where: { id: userId }, select: { guild_id: true } })).map((member) => member.guild_id);
}
async function toDiscoveryList(guilds) {
    if (!guilds.length)
        return [];
    const showAll = util_1.Config.get().guild.discovery.showAllGuilds;
    const categoryIds = [...new Set(guilds.map((guild) => guild.primary_category_id).filter((id) => id != null))];
    const [categories, online] = await Promise.all([
        categoryIds.length ? database_1.Categories.find({ where: { id: (0, typeorm_1.In)(categoryIds) } }) : Promise.resolve([]),
        database_1.Guild.countOnlineMembersIn(guilds.map((guild) => guild.id)),
    ]);
    const context = { categories: new Map(categories.map((category) => [category.id, category])), online };
    return (await Promise.all(guilds.map((guild) => guild.toDiscoverableGuild(showAll, context)))).filter((guild) => guild !== null);
}
const listedFilter = (parameters, hiddenIds) => {
    const add = (value) => {
        parameters.push(value);
        return `$${parameters.length}`;
    };
    const clauses = ["g.discovery_excluded = false", "g.federated_instance IS NULL"];
    if (!util_1.Config.get().guild.discovery.showAllGuilds)
        clauses.push((0, Sql_1.sqlArrayIncludes)(add("DISCOVERABLE"), "g.features"));
    if (hiddenIds.length)
        clauses.push(`NOT (${(0, Sql_1.sqlArrayIncludes)("g.id", add(hiddenIds))})`);
    return { clauses, add };
};
async function searchLocalDiscovery(options) {
    const parameters = [];
    const { clauses, add } = listedFilter(parameters, options.hiddenIds ?? []);
    const query = (0, util_1.discoveryQuery)(options.query);
    query.words.forEach((word) => {
        const [from, to] = (0, util_1.discoveryPrefixRange)(word);
        clauses.push(`g.id IN (SELECT t.guild_id FROM discovery_terms t WHERE t.term >= ${add(from)} AND t.term < ${add(to)})`);
    });
    const categories = options.categoryIds ?? [];
    if (categories.length)
        clauses.push(`(${(0, Sql_1.sqlArrayIncludes)("g.primary_category_id", add(categories))} OR g.id IN (SELECT c.guild_id FROM discovery_terms c WHERE ${(0, Sql_1.sqlArrayIncludes)("c.term", add(categories.map(util_1.discoveryCategoryTerm)))}))`);
    const where = clauses.join(" AND ");
    const countParameters = [...parameters];
    const exact = query.exact ? `CASE WHEN EXISTS (SELECT 1 FROM discovery_terms x WHERE x.guild_id = g.id AND x.term = ${add(query.exact)}) THEN 1 ELSE 0 END` : "0";
    const since = add(String(BigInt(Math.max(0, (options.now ?? Date.now()) - util_1.DISCOVERY_ACTIVE_WINDOW - util_1.Snowflake.EPOCH)) << 22n));
    const rows = await database_1.Guild.query(`SELECT r.id FROM (SELECT g.id AS id, ${exact} AS exact, g.discovery_weight AS weight, COALESCE(g.member_count, 0) AS members, COALESCE((SELECT MAX(ch.last_message_id) FROM channels ch WHERE ch.guild_id = g.id), 0) AS active FROM guilds g WHERE ${where}) r ORDER BY r.exact DESC, r.weight DESC, CASE WHEN r.active >= CAST(${since} AS bigint) THEN 1 ELSE 0 END DESC, r.members DESC, r.active DESC, r.id ASC LIMIT ${add(options.limit)} OFFSET ${add(options.offset)}`, parameters);
    const [{ count }] = await database_1.Guild.query(`SELECT COUNT(*) AS count FROM guilds g WHERE ${where}`, countParameters);
    const ids = rows.map((row) => String(row.id));
    const guilds = ids.length ? await database_1.Guild.find({ where: { id: (0, typeorm_1.In)(ids) } }) : [];
    const byId = new Map(guilds.map((guild) => [guild.id, guild]));
    return { total: Number(count) || 0, guilds: ids.flatMap((id) => byId.get(id) ?? []) };
}
async function localDiscoveryCategoryCounts(options) {
    const parameters = [];
    const { clauses, add } = listedFilter(parameters, options.hiddenIds ?? []);
    for (const word of (0, util_1.discoveryQuery)(options.query).words) {
        const [from, to] = (0, util_1.discoveryPrefixRange)(word);
        clauses.push(`g.id IN (SELECT t.guild_id FROM discovery_terms t WHERE t.term >= ${add(from)} AND t.term < ${add(to)})`);
    }
    const rows = await database_1.Guild.query(`SELECT g.primary_category_id AS id, COUNT(*) AS count FROM guilds g WHERE ${clauses.join(" AND ")} AND g.primary_category_id IS NOT NULL GROUP BY g.primary_category_id ORDER BY count DESC, id ASC`, parameters);
    return rows.map((row) => ({ id: Number(row.id), count: Number(row.count) }));
}
const INDEX_SELECT = {
    id: true,
    name: true,
    description: true,
    features: true,
    discovery_excluded: true,
    federated_instance: true,
    primary_category_id: true,
    discovery_metadata: true,
};
const guildDiscoveryTerms = (guild, showAllGuilds = util_1.Config.get().guild.discovery.showAllGuilds) => (0, util_1.isLocallyDiscoverable)(guild, showAllGuilds)
    ? (0, util_1.discoveryTerms)({
        name: guild.name,
        description: guild.description,
        keywords: guild.discovery_metadata?.keywords ?? [],
        category_ids: [...(guild.primary_category_id != null ? [guild.primary_category_id] : []), ...(guild.discovery_metadata?.category_ids ?? [])],
    })
    : [];
exports.guildDiscoveryTerms = guildDiscoveryTerms;
const writeTerms = async (guildId, terms) => {
    await database_1.Guild.getRepository().manager.transaction(async (manager) => {
        await (0, Sql_1.lockTransaction)(manager, `discovery-terms:${guildId}`);
        await manager.query(`DELETE FROM discovery_terms WHERE guild_id = $1`, [guildId]);
        for (let start = 0; start < terms.length; start += 100) {
            const chunk = terms.slice(start, start + 100);
            const values = chunk.map((_, index) => `($${index * 3 + 1}, $${index * 3 + 2}, $${index * 3 + 3})`).join(", ");
            await manager.query(`INSERT INTO discovery_terms (term, guild_id, weight) VALUES ${values}`, chunk.flatMap((row) => [row.term, guildId, row.weight]));
        }
    });
};
const storedTerms = async (guildIds) => {
    const stored = new Map(guildIds.map((id) => [id, []]));
    if (!guildIds.length)
        return stored;
    const rows = await database_1.Guild.query(`SELECT guild_id, term, weight FROM discovery_terms WHERE ${(0, Sql_1.sqlArrayIncludes)("guild_id", "$1")}`, [guildIds]);
    for (const row of rows)
        stored.get(String(row.guild_id))?.push({ term: row.term, weight: Number(row.weight) });
    return stored;
};
const syncGuilds = async (guilds) => {
    const stored = await storedTerms(guilds.map((guild) => guild.id));
    let changed = 0;
    for (const guild of guilds) {
        const terms = (0, exports.guildDiscoveryTerms)(guild);
        if ((0, util_1.sameDiscoveryTerms)(terms, stored.get(guild.id) ?? []))
            continue;
        await writeTerms(guild.id, terms);
        changed++;
    }
    return changed;
};
async function indexDiscoveryGuild(guildId) {
    const guild = await database_1.Guild.findOne({ where: { id: guildId }, select: INDEX_SELECT });
    if (!guild)
        return;
    await syncGuilds([guild]);
}
const reindexDiscoverySoon = (guildId) => {
    indexDiscoveryGuild(guildId).catch((error) => console.warn(`[Discovery] Couldn't index server ${guildId}:`, error.message));
};
exports.reindexDiscoverySoon = reindexDiscoverySoon;
async function reindexDiscovery(until = Infinity) {
    let after = "0";
    let changed = 0;
    for (;;) {
        const guilds = await database_1.Guild.createQueryBuilder("g")
            .select(Object.keys(INDEX_SELECT).map((key) => `g.${key}`))
            .where("g.id > CAST(:after AS bigint)", { after })
            .orderBy("g.id", "ASC")
            .limit(REINDEX_BATCH)
            .getMany();
        if (!guilds.length)
            break;
        changed += await syncGuilds(guilds);
        after = guilds[guilds.length - 1].id;
        if (guilds.length < REINDEX_BATCH || Date.now() >= until || reindexStopping)
            break;
    }
    return changed;
}
const runDiscoveryIndex = () => (0, database_1.withJobLease)("discovery-index", () => reindexDiscovery(), REINDEX_INTERVAL - 30_000);
exports.runDiscoveryIndex = runDiscoveryIndex;
let reindexTimer = null;
let reindexStopping = false;
let reindexing;
function startDiscoveryIndexer() {
    if (reindexTimer || reindexStopping)
        return;
    const run = () => {
        if (reindexing || reindexStopping)
            return reindexing;
        reindexing = (0, exports.runDiscoveryIndex)()
            .then((result) => result.held && result.value && console.log(`[Discovery] Indexed ${result.value} servers for search`))
            .catch((error) => console.warn("[Discovery] Search index refresh failed:", error.message))
            .finally(() => {
            reindexing = undefined;
        });
        return reindexing;
    };
    const initial = setTimeout(run, 5_000);
    initial.unref?.();
    reindexTimer = setInterval(run, REINDEX_INTERVAL);
    reindexTimer.unref?.();
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        reindexStopping = true;
        clearTimeout(initial);
        if (reindexTimer)
            clearInterval(reindexTimer);
        await reindexing;
    });
}
//# sourceMappingURL=Discovery.js.map