"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instanceFilter = void 0;
exports.markJoined = markJoined;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const federation_1 = require("@spacebar/api/util/utility/federation");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
const instanceFilter = (raw) => {
    const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    return value && (0, util_1.isInstanceId)(value) ? value : null;
};
exports.instanceFilter = instanceFilter;
async function markJoined(directory, user_id) {
    const guilds = directory.guilds ?? [];
    if (!user_id || !guilds.length)
        return directory;
    const canonicalOf = (guild) => {
        const parsed = (0, util_1.parseCanonicalId)(guild.id.toLowerCase());
        return parsed ? `@${parsed.id}@${parsed.instance}` : `@${guild.id}@${guild.instance.toLowerCase()}`;
    };
    const mirrors = await database_1.FederatedObject.find({ where: { canonical: (0, typeorm_1.In)(guilds.map(canonicalOf)) }, select: { canonical: true, local_id: true } });
    const localIds = new Map(mirrors.map((mirror) => [mirror.canonical, mirror.local_id]));
    const memberships = localIds.size ? await database_1.Member.find({ where: { id: user_id, guild_id: (0, typeorm_1.In)([...localIds.values()]) }, select: { guild_id: true } }) : [];
    const joined = new Set(memberships.map((member) => member.guild_id));
    return {
        ...directory,
        guilds: guilds.map((guild) => {
            const local = localIds.get(canonicalOf(guild));
            return { ...guild, joined_guild_id: local && joined.has(local) ? local : null };
        }),
    };
}
router.get("/", (0, middlewares_1.route)({
    description: "Other instances from the registry and a page of the servers they list for global discovery, searched by name, keywords and description from the cached listings, with icons through this instance's media proxy",
    query: {
        query: { type: "string", description: "Words that must each start a word in the name, description or keywords" },
        category_id: { type: "number", description: "Only servers in this primary or secondary category" },
        instance: { type: "string", description: "Only servers on this instance id" },
        sort: { type: "string", description: "relevance (default), active, members or newest" },
        offset: { type: "number" },
        limit: { type: "number", description: "24 by default, 48 at most" },
    },
}), async (req, res) => {
    const { offset, limit } = (0, Discovery_1.discoveryPage)(req.query, 24);
    res.set("Cache-Control", "private, max-age=30");
    const directory = await (0, federation_1.searchDirectory)({
        query: String(req.query.query ?? ""),
        categoryIds: (0, Discovery_1.discoveryCategories)(req.query.category_id),
        instance: (0, exports.instanceFilter)(req.query.instance),
        sort: (0, util_1.discoverySort)(req.query.sort),
        offset,
        limit,
    });
    res.json(await markJoined(directory, req.user_id));
});
exports.default = router;
//# sourceMappingURL=discovery.js.map