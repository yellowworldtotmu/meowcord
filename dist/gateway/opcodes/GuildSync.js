"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onGuildSync = onGuildSync;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const RequestGuildMembers_1 = require("./RequestGuildMembers");
// TODO: only show roles/members that have access to this channel
// TODO: config: to list all members (even those who are offline) sorted by role, or just those who are online
// TODO: rewrite typeorm
async function onGuildSync({ d }) {
    const sw = extensions_1.Stopwatch.startNew();
    if (!Array.isArray(d))
        throw new Error("Invalid payload for GUILD_SYNC");
    if (util_1.Config.get().offload.gateway.guildSyncUrl !== null) {
        if (await (0, gateway_1.handleOffloadedGatewayRequest)(this, util_1.Config.get().offload.gateway.guildSyncUrl, d))
            return;
    }
    const guild_ids = d.filter((id) => typeof id === "string").slice(0, 200);
    const joinedGuildIds = await database_1.Member.find({
        where: { id: this.user_id, guild_id: (0, typeorm_1.In)(guild_ids) },
        select: { guild_id: true },
    }).then((members) => members.map((m) => m.guild_id));
    const tasks = joinedGuildIds.map((guildId) => (0, extensions_1.timePromise)(async () => handleGuildSync(this, guildId)));
    // not awaiting lol
    Promise.all(tasks)
        .then((res) => {
        console.log(`[Gateway/${this.user_id}] GUILD_SYNC processed ${guild_ids.length} guilds in ${sw.elapsed().totalMilliseconds}ms:`, {
            ...Object.fromEntries(res.map((r) => [r.result.id, `${r.result.id}: ${r.result.members.length}U/${r.result.presences.length}P in ${r.elapsed.totalMilliseconds}ms`])),
        });
    })
        .catch((err) => {
        console.error(`[Gateway/${this.user_id}] Error processing GUILD_SYNC:`, err);
    });
}
async function handleGuildSync(ws, guild_id) {
    const res = { id: guild_id, presences: [], members: [] };
    if (ws.isBot && !ws.intents?.has(util_1.Intents.FLAGS.GUILD_MEMBERS))
        return res;
    const permissions = await (0, util_1.getPermission)(ws.user_id, guild_id);
    if (!permissions.has("VIEW_CHANNEL"))
        return res;
    const moderator = permissions.has("MANAGE_ROLES") || permissions.has("KICK_MEMBERS") || permissions.has("BAN_MEMBERS");
    if (!ws.isBot && moderator) {
        const now = Date.now();
        ws.fullMemberRequests ??= {};
        if (now - (ws.fullMemberRequests[guild_id] ?? 0) < RequestGuildMembers_1.FullMemberRequestWindow)
            return res;
        ws.fullMemberRequests[guild_id] = now;
    }
    const members = await database_1.Member.find({
        where: { guild_id },
        relations: { user: true, roles: true, guild: true },
        order: { id: "ASC" },
        take: ws.isBot || moderator ? undefined : 100,
    });
    res.members = members.map((m) => m.toPublicMember());
    if (!ws.isBot || ws.intents?.has(util_1.Intents.FLAGS.GUILD_PRESENCES)) {
        const presences = await (0, util_1.getUserPresences)(members.map((m) => m.id));
        res.presences = members.filter((m) => presences.has(m.id)).map((m) => ({ user: m.user.toPublicUser(), guild_id, ...presences.get(m.id) }));
    }
    await (0, gateway_1.Send)(ws, {
        op: gateway_1.OPCODES.Dispatch,
        t: "GUILD_SYNC",
        s: ws.sequence++,
        d: res,
    });
    return res;
}
//# sourceMappingURL=GuildSync.js.map