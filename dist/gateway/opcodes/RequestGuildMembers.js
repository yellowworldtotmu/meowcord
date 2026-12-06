"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FullMemberRequestWindow = void 0;
exports.onRequestGuildMembers = onRequestGuildMembers;
const Sql_1 = require("@spacebar/database/Sql");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const instanceOf_1 = require("./instanceOf");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
exports.FullMemberRequestWindow = 30_000;
async function onRequestGuildMembers({ d }) {
    const startTime = Date.now();
    // Schema validation can only accept either string or array, so transforming it here to support both
    if (!d.guild_id)
        throw new Error('"guild_id" is required');
    d.guild_id = Array.isArray(d.guild_id) ? d.guild_id[0] : d.guild_id;
    if (d.user_ids && !Array.isArray(d.user_ids))
        d.user_ids = [d.user_ids];
    if (util_1.Config.get().offload.gateway.guildMembersUrl !== null) {
        const guildIds = Array.isArray(d.guild_id) ? d.guild_id : [d.guild_id];
        if (await (0, gateway_1.handleOffloadedGatewayRequest)(this, util_1.Config.get().offload.gateway.guildMembersUrl, guildIds))
            return;
    }
    instanceOf_1.check.call(this, schemas_1.RequestGuildMembersSchema, d);
    const { presences, nonce: requestNonce, query: requestQuery } = d;
    let { limit, user_ids, guild_id } = d;
    const nonce = typeof requestNonce === "string" && requestNonce.length <= UserFieldCaps_1.UserFieldCaps.memberRequestNonce ? requestNonce : undefined;
    // some discord libraries send empty string as query when they meant to send undefined, which was leading to errors being thrown in this handler
    const query = requestQuery != "" ? (0, UserFieldCaps_1.clampText)(requestQuery, UserFieldCaps_1.UserFieldCaps.memberQuery) : undefined;
    guild_id = guild_id;
    user_ids = user_ids?.slice(0, UserFieldCaps_1.UserFieldCaps.memberRequestUserIds);
    if (d.query && (!limit || Number.isNaN(limit))) {
        console.log("Query:", d);
        throw new Error('"query" requires "limit" to be set');
    }
    if (d.query && user_ids) {
        console.log("Query:", d);
        throw new Error('"query" and "user_ids" are mutually exclusive');
    }
    // TODO: Configurable limit?
    if ((query || (user_ids && user_ids.length > 0)) && (!limit || limit > 100))
        limit = 100;
    if (!(await database_1.Member.exists({ where: { id: this.user_id, guild_id } })))
        return;
    const permissions = await (0, util_1.getPermission)(this.user_id, guild_id);
    permissions.hasThrow("VIEW_CHANNEL");
    const fullList = !query && !user_ids?.length;
    const moderator = permissions.has("MANAGE_ROLES") || permissions.has("KICK_MEMBERS") || permissions.has("BAN_MEMBERS");
    if (this.isBot && fullList && !this.intents?.has(util_1.Intents.FLAGS.GUILD_MEMBERS))
        return;
    const withPresences = !!presences && (!this.isBot || !!this.intents?.has(util_1.Intents.FLAGS.GUILD_PRESENCES));
    if (fullList && limit && !this.isBot && !moderator)
        limit = Math.min(Math.abs(Number(limit)) || 100, 100);
    if (fullList && !limit && !this.isBot) {
        if (!moderator)
            return;
        const now = Date.now();
        this.fullMemberRequests ??= {};
        const last = this.fullMemberRequests[guild_id] ?? 0;
        if (now - last < exports.FullMemberRequestWindow)
            return (0, gateway_1.Send)(this, {
                op: gateway_1.OPCODES.Dispatch,
                s: this.sequence++,
                t: "RATE_LIMITED",
                d: {
                    opcode: gateway_1.OPCODES.Request_Guild_Members,
                    retry_after: (exports.FullMemberRequestWindow - (now - last)) / 1000,
                    meta: { guild_id, nonce },
                },
            });
        this.fullMemberRequests[guild_id] = now;
    }
    const db = (0, database_1.getDatabase)();
    if (!db)
        throw new Error("Database not initialized");
    const selection = db.getRepository(database_1.Member).createQueryBuilder("member").where("member.guild_id = :guild_id", { guild_id });
    if (query) {
        selection
            .leftJoin("member.user", "user")
            .andWhere(`(${(0, Sql_1.sqlLike)("user.username", ":query")} OR ${(0, Sql_1.sqlLike)("user.global_name", ":query")} OR ${(0, Sql_1.sqlLike)("member.nick", ":query")})`, {
            query: `${query}%`,
        });
    }
    else if (user_ids?.length) {
        selection.andWhere("member.id IN (:...user_ids)", { user_ids });
    }
    const memberCount = await selection.getCount();
    const memberResultCount = limit ? Math.min(memberCount, Math.abs(Number(limit))) : memberCount;
    const baseData = {
        guild_id,
        nonce,
    };
    const chunkSize = 1000;
    const chunkCount = Math.ceil(memberResultCount / chunkSize);
    let sentChunkCount = 0;
    let notFound = [];
    let cursor;
    let remaining = memberResultCount;
    while (remaining > 0) {
        const page = selection.clone().select("member.id", "id").orderBy("member.id", "ASC").limit(Math.min(chunkSize, remaining));
        if (cursor)
            page.andWhere("member.id > :cursor", { cursor });
        const ids = (await page.getRawMany()).map((row) => row.id);
        if (!ids.length)
            break;
        cursor = ids[ids.length - 1];
        remaining -= ids.length;
        const hydrated = await database_1.Member.attachRoles(await database_1.Member.find({
            where: { guild_id, id: (0, typeorm_1.In)(ids) },
            relations: { user: true },
        }));
        const byId = new Map(hydrated.map((member) => [member.id, member]));
        const chunk = ids.map((id) => byId.get(id)).filter((member) => !!member);
        if (user_ids?.length)
            notFound = user_ids.filter((id) => !byId.has(id));
        let presenceList = [];
        if (withPresences) {
            const presenceMap = await (0, util_1.getUserPresences)(chunk.map((m) => m.id));
            presenceList = chunk.filter((m) => presenceMap.has(m.id)).map((m) => ({ user: { id: m.id }, ...presenceMap.get(m.id) }));
        }
        await (0, gateway_1.Send)(this, {
            op: gateway_1.OPCODES.Dispatch,
            s: this.sequence++,
            t: "GUILD_MEMBERS_CHUNK",
            d: {
                ...baseData,
                members: chunk.map((member) => ({
                    ...member.toPublicMember(),
                    roles: member.roles.filter((r) => r.id !== guild_id).map((r) => r.id),
                })),
                presences: presences ? presenceList : undefined,
                chunk_index: sentChunkCount,
                chunk_count: chunkCount,
                ...(sentChunkCount == 0 ? { not_found: notFound } : {}),
            },
        });
        sentChunkCount++;
        console.log(`[Gateway/${this.user_id}] REQUEST_GUILD_MEMBERS @ ${Date.now() - startTime}ms for guild ${guild_id}: pushed ${sentChunkCount}/${chunkCount} chunks (${memberResultCount} total members considered)`);
    }
    if (sentChunkCount == 0)
        await (0, gateway_1.Send)(this, {
            op: gateway_1.OPCODES.Dispatch,
            s: this.sequence++,
            t: "GUILD_MEMBERS_CHUNK",
            d: {
                ...baseData,
                members: [],
                presences: presences ? [] : undefined,
                chunk_index: 0,
                chunk_count: 1,
                not_found: user_ids?.length ? user_ids : notFound,
            },
        });
    console.log(`[Gateway/${this.user_id}] REQUEST_GUILD_MEMBERS took ${Date.now() - startTime}ms for guild ${guild_id} with ${memberResultCount} (${memberCount}) members`);
}
//# sourceMappingURL=RequestGuildMembers.js.map