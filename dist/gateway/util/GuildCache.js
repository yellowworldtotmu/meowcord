"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateGuildCache = invalidateGuildCache;
exports.getGuildCache = getGuildCache;
const Sql_1 = require("@spacebar/database/Sql");
const typeorm_1 = require("typeorm");
const extensions_1 = require("@spacebar/extensions");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const threadTypes = [schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD, schemas_1.ChannelType.GUILD_NEWS_THREAD];
const maxAge = 5 * 60 * 1000;
const maxGuilds = 2000;
const entries = new Map();
const invalidatedAt = new Map();
let generation = 0;
let floor = 0;
let subscription;
function invalidateGuildCache(guild_id) {
    entries.delete(guild_id);
    invalidatedAt.set(guild_id, ++generation);
    if (invalidatedAt.size <= maxGuilds * 4)
        return;
    invalidatedAt.clear();
    floor = generation;
}
const subscribe = () => (subscription ??= (0, util_1.listenEvent)(util_1.GuildCacheEventId, (event) => event.data?.guild_id && invalidateGuildCache(event.data.guild_id))
    .then(() => true)
    .catch((e) => {
    console.error("[GuildCache] could not listen for invalidations, caching is off", e);
    return false;
}));
const plain = (value) => JSON.parse((0, util_1.JSONStringify)(value));
const dateString = (value) => (value ? new Date(value).toISOString() : undefined);
async function load(guildIds) {
    const [channels, emojis, roles, stickers] = await Promise.all([
        database_1.Channel.find({
            where: { guild_id: (0, typeorm_1.In)(guildIds), type: (0, typeorm_1.Not)((0, typeorm_1.In)(threadTypes)) },
            relations: { available_tags: true },
        }),
        database_1.Emoji.find({ where: { guild_id: (0, typeorm_1.In)(guildIds) } }),
        database_1.Role.find({ where: { guild_id: (0, typeorm_1.In)(guildIds) } }),
        database_1.Sticker.find({ where: { guild_id: (0, typeorm_1.In)(guildIds) } }),
    ]);
    const channelsByGuild = (0, extensions_1.arrayGroupBy)(channels, (c) => c.guild_id);
    const emojisByGuild = (0, extensions_1.arrayGroupBy)(emojis, (e) => e.guild_id);
    const rolesByGuild = (0, extensions_1.arrayGroupBy)(roles, (r) => r.guild_id);
    const stickersByGuild = (0, extensions_1.arrayGroupBy)(stickers, (s) => s.guild_id);
    return new Map(guildIds.map((id) => [
        id,
        {
            channels: plain(channelsByGuild.get(id) ?? []),
            roles: plain(rolesByGuild.get(id) ?? []),
            emojis: plain(emojisByGuild.get(id) ?? []),
            stickers: plain(stickersByGuild.get(id) ?? []),
        },
    ]));
}
async function getGuildCache(guildIds) {
    const result = new Map();
    if (!guildIds.length)
        return result;
    const started = ++generation;
    const [cacheable, live] = await Promise.all([
        subscribe(),
        (0, database_1.getDatabase)().query(`SELECT id, guild_id, last_message_id, last_pin_timestamp, e2ee_enabled_at, version FROM channels WHERE ${(0, Sql_1.sqlArrayIncludes)("guild_id", "$1")} AND NOT (${(0, Sql_1.sqlArrayIncludes)("type", "$2")})`, [guildIds, threadTypes]),
    ]);
    const liveByGuild = (0, extensions_1.arrayGroupBy)(live, (c) => c.guild_id);
    const now = Date.now();
    const missing = guildIds.filter((id) => {
        const cached = entries.get(id);
        if (!cached || now - cached.at > maxAge)
            return true;
        const channels = liveByGuild.get(id) ?? [];
        if (channels.length !== cached.entry.channels.length)
            return true;
        const known = new Set(cached.entry.channels.map((c) => c.id));
        if (channels.some((c) => !known.has(c.id)))
            return true;
        result.set(id, cached.entry);
        return false;
    });
    if (missing.length) {
        const loaded = await load(missing);
        for (const [id, entry] of loaded) {
            result.set(id, entry);
            if (!cacheable || Math.max(invalidatedAt.get(id) ?? 0, floor) >= started)
                continue;
            entries.delete(id);
            entries.set(id, { entry, at: now });
        }
        for (const id of entries.keys()) {
            if (entries.size <= maxGuilds)
                break;
            entries.delete(id);
        }
    }
    const liveById = new Map(live.map((c) => [c.id, c]));
    for (const [id, entry] of result)
        result.set(id, {
            ...entry,
            channels: entry.channels.map((channel) => {
                const fresh = liveById.get(channel.id);
                if (!fresh)
                    return { ...channel };
                return {
                    ...channel,
                    last_message_id: fresh.last_message_id,
                    version: `${fresh.version}`,
                    last_pin_timestamp: dateString(fresh.last_pin_timestamp),
                    e2ee_enabled_at: fresh.e2ee_enabled_at ? new Date(fresh.e2ee_enabled_at).toISOString().replace("Z", "+00:00") : null,
                };
            }),
        });
    return result;
}
//# sourceMappingURL=GuildCache.js.map