"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildMemberList = buildMemberList;
exports.markMemberListsStale = markMemberListsStale;
exports.resubscribeMemberLists = resubscribeMemberLists;
exports.resyncMemberList = resyncMemberList;
exports.onLazyRequest = onLazyRequest;
const tslib_1 = require("tslib");
const murmurhash3_gc_1 = tslib_1.__importDefault(require("murmurhash-js/murmurhash3_gc"));
const typeorm_1 = require("typeorm");
const ThreadSync_1 = require("../util/ThreadSync");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const gateway_1 = require("@spacebar/gateway");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const instanceOf_1 = require("./instanceOf");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const MAX_LIST_MEMBERS = 5000;
const OFFLINE_GROUP_LIMIT = 1000;
const RANGE_SIZE = 100;
const MAX_RANGES = 5;
const MAX_OPS = 50;
const REFRESH_DELAY = 500;
const lists = new Map();
const guildLists = new Map();
const guildMembers = new Map();
const refreshes = new Map();
const broadcasts = new Set();
let stopping = false;
const shutdownRequested = () => stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested;
function getListId(channel) {
    const perms = [];
    for (const { id, allow, deny } of channel.permission_overwrites ?? []) {
        if (BigInt(allow) & util_1.Permissions.FLAGS.VIEW_CHANNEL)
            perms.push(`allow:${id}`);
        else if (BigInt(deny) & util_1.Permissions.FLAGS.VIEW_CHANNEL)
            perms.push(`deny:${id}`);
    }
    return perms.length ? (0, murmurhash3_gc_1.default)(perms.sort().join(",")).toString() : "everyone";
}
function loadGuildMembers(guild_id) {
    const cached = guildMembers.get(guild_id);
    if (cached)
        return cached;
    const load = (async () => {
        const [guild, roles, members] = await Promise.all([
            database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, owner_id: true } }),
            database_1.Role.find({ where: { guild_id } }),
            database_1.Member.find({
                where: { guild_id },
                relations: { user: true },
                take: MAX_LIST_MEMBERS,
            }),
        ]);
        await database_1.Member.attachRoles(members, roles);
        return { guild, roles, members };
    })();
    if (!guildLists.has(guild_id))
        return load;
    guildMembers.set(guild_id, load);
    load.catch(() => guildMembers.get(guild_id) === load && guildMembers.delete(guild_id));
    return load;
}
async function loadMembers(guild_id, channel_id) {
    const [{ guild, roles, members }, channel] = await Promise.all([loadGuildMembers(guild_id), database_1.Channel.findOneOrFail({ where: { id: channel_id, guild_id } })]);
    const visible = members.filter((member) => util_1.Permissions.finalPermission({
        user: {
            id: member.id,
            roles: [guild_id, ...member.roles.map((r) => r.id)],
            communication_disabled_until: null,
            flags: 0,
        },
        guild: { id: guild.id, owner_id: guild.owner_id, roles },
        channel: { overwrites: channel.permission_overwrites },
    }).has("VIEW_CHANNEL"));
    return { roles, channel, members, visible };
}
async function layoutMembers({ roles, channel, members, visible }, guild_id) {
    const presences = await (0, util_1.getUserPresences)(visible.map((x) => x.id));
    const hoisted = roles.filter((r) => r.hoist && r.id !== guild_id).sort((a, b) => b.position - a.position);
    const displayName = (m) => (m.nick || m.user.global_name || m.user.username || "").toLowerCase();
    const byName = (a, b) => displayName(a).localeCompare(displayName(b)) || a.id.localeCompare(b.id);
    const groups = new Map([...hoisted.map((r) => [r.id, []]), ["online", []], ["offline", []]]);
    for (const member of visible) {
        if (!presences.has(member.id)) {
            groups.get("offline").push(member);
            continue;
        }
        const role = hoisted.find((r) => member.roles.some((x) => x.id === r.id));
        groups.get(role?.id ?? "online").push(member);
    }
    if (visible.length > OFFLINE_GROUP_LIMIT)
        groups.set("offline", []);
    const toEntry = (member, presence) => {
        const state = {
            user: { id: member.id },
            status: presence?.status ?? "offline",
            client_status: presence?.client_status ?? {},
            activities: presence?.activities ?? [],
        };
        const data = {
            ...member.toPublicMember(),
            roles: member.roles.filter((r) => r.id !== guild_id).map((r) => r.id),
            user: member.user.toPartialUser(),
        };
        return {
            key: `member:${member.id}`,
            compare: JSON.stringify({ ...data, presence: state }),
            item: {
                member: {
                    ...data,
                    presence: {
                        ...state,
                        processed_at_timestamp: presence?.processed_at_timestamp ?? Date.now(),
                    },
                },
            },
        };
    };
    const entries = [];
    const groupList = [];
    for (const [id, groupMembers] of groups) {
        if (!groupMembers.length)
            continue;
        const group = { id, count: groupMembers.length };
        groupList.push(group);
        entries.push({ key: `group:${id}`, compare: JSON.stringify(group), item: { group } });
        for (const member of groupMembers.sort(byName))
            entries.push(toEntry(member, presences.get(member.id)));
    }
    return {
        id: getListId(channel),
        guild_id,
        member_count: members.length,
        online_count: visible.filter((x) => presences.has(x.id)).length,
        groups: groupList,
        entries,
    };
}
async function buildMemberList(guild_id, channel_id) {
    const list = await layoutMembers(await loadMembers(guild_id, channel_id), guild_id);
    return { ...list, items: list.entries.map((x) => x.item) };
}
function rebuild(state) {
    state.pending ??= (async () => {
        try {
            const reload = !state.loaded || state.stale === "members";
            state.stale = undefined;
            if (reload)
                state.loaded = await loadMembers(state.guild_id, state.channel_id);
            state.list = await layoutMembers(state.loaded, state.guild_id);
            return state.list;
        }
        finally {
            state.pending = undefined;
        }
    })();
    return state.pending;
}
function diffEntries(before, after) {
    const keys = before.map((x) => x.key);
    const compares = before.map((x) => x.compare);
    const target = new Map(after.map((x, i) => [x.key, i]));
    const ops = [];
    for (let i = keys.length - 1; i >= 0; i--) {
        if (target.has(keys[i]))
            continue;
        ops.push({ op: "DELETE", index: i });
        keys.splice(i, 1);
        compares.splice(i, 1);
    }
    for (let i = 0; i < after.length; i++) {
        if (ops.length > MAX_OPS)
            return undefined;
        const { key, compare, item } = after[i];
        if (keys[i] === key) {
            if (compares[i] !== compare)
                ops.push({ op: "UPDATE", index: i, item });
            compares[i] = compare;
            continue;
        }
        const from = keys.indexOf(key, i + 1);
        const displaced = i < keys.length ? target.get(keys[i]) - i : -1;
        if (from !== -1 && displaced > from - i) {
            ops.push({ op: "DELETE", index: i });
            keys.splice(i, 1);
            compares.splice(i, 1);
            i--;
            continue;
        }
        if (from !== -1) {
            ops.push({ op: "DELETE", index: from });
            keys.splice(from, 1);
            compares.splice(from, 1);
        }
        ops.push({ op: "INSERT", index: i, item });
        keys.splice(i, 0, key);
        compares.splice(i, 0, compare);
    }
    return ops.length > MAX_OPS ? undefined : ops;
}
const syncOps = (list, ranges) => ranges.map((range) => ({
    op: "SYNC",
    range,
    items: list.entries.slice(range[0], range[1] + 1).map((x) => x.item),
}));
function sendListUpdate(socket, list, ops) {
    const work = (0, gateway_1.Send)(socket, {
        op: gateway_1.OPCODES.Dispatch,
        s: socket.sequence++,
        t: "GUILD_MEMBER_LIST_UPDATE",
        d: {
            ops,
            online_count: list.online_count,
            member_count: list.member_count,
            id: list.id,
            guild_id: list.guild_id,
            groups: list.groups,
        },
    }).finally(() => broadcasts.delete(work));
    broadcasts.add(work);
    return work;
}
function dropState(state) {
    if (state.timer)
        clearTimeout(state.timer);
    lists.delete(state.key);
    const keys = guildLists.get(state.guild_id);
    keys?.delete(state.key);
    if (keys?.size)
        return;
    guildLists.delete(state.guild_id);
    guildMembers.delete(state.guild_id);
}
function liveSubscribers(state) {
    const live = [];
    for (const socket of [...state.subscribers]) {
        const current = (0, gateway_1.resolveSocket)(socket);
        if (current !== socket) {
            state.subscribers.delete(socket);
            state.subscribers.add(current);
        }
        if (current.readyState === 3 || current.member_lists?.[state.guild_id]?.key !== state.key) {
            state.subscribers.delete(current);
            continue;
        }
        if (current.readyState === 1)
            live.push(current);
    }
    return live;
}
function refresh(state) {
    state.timer = undefined;
    if (shutdownRequested())
        return Promise.resolve();
    const running = refreshes.get(state);
    if (running)
        return running;
    const work = refreshOnce(state).finally(() => {
        refreshes.delete(state);
        if (state.stale && !shutdownRequested() && lists.get(state.key) === state)
            scheduleRefresh(state);
    });
    refreshes.set(state, work);
    return work;
}
async function refreshOnce(state) {
    if (!liveSubscribers(state).length)
        return dropState(state);
    const before = state.list;
    const after = await rebuild(state);
    if (shutdownRequested())
        return;
    if (state.key !== `${state.guild_id}:${after.id}`) {
        dropState(state);
        await Promise.all(liveSubscribers(state).map((socket) => resyncMemberList(socket, state.guild_id).catch((e) => console.error(`[Gateway/${socket.user_id}] member list resync failed`, e))));
        return;
    }
    const ops = before ? diffEntries(before.entries, after.entries) : undefined;
    if (ops?.length === 0 && before?.online_count === after.online_count && before?.member_count === after.member_count)
        return;
    await Promise.all(liveSubscribers(state).map((socket) => sendListUpdate(socket, after, ops ?? syncOps(after, socket.member_lists[state.guild_id].ranges)).catch((e) => console.error(`[Gateway/${socket.user_id}] member list update failed`, e))));
}
function scheduleRefresh(state) {
    state.timer ??= setTimeout(() => refresh(state).catch((error) => console.error(`[Gateway] member list refresh for ${state.guild_id} failed`, error)), REFRESH_DELAY).unref();
}
function markMemberListsStale(guild_id, staleness) {
    if (shutdownRequested())
        return;
    if (staleness === "members")
        guildMembers.delete(guild_id);
    for (const key of guildLists.get(guild_id) ?? []) {
        const state = lists.get(key);
        if (!state)
            continue;
        if (state.stale !== "members")
            state.stale = staleness;
        scheduleRefresh(state);
    }
}
function resubscribeMemberLists(socket) {
    if (shutdownRequested())
        return;
    for (const subscription of Object.values(socket.member_lists ?? {}))
        lists.get(subscription.key)?.subscribers.add(socket);
}
function normalizeRanges(ranges) {
    const seen = new Set();
    const result = [];
    for (const range of ranges) {
        if (!Array.isArray(range) || range.length !== 2)
            continue;
        const start = Math.max(0, Math.floor(Number(range[0]) || 0));
        const end = Math.min(Math.max(start, Math.floor(Number(range[1]) || 0)), start + RANGE_SIZE - 1);
        if (seen.has(`${start}:${end}`))
            continue;
        seen.add(`${start}:${end}`);
        result.push([start, end]);
        if (result.length >= MAX_RANGES)
            break;
    }
    return result;
}
async function subscribeMemberList(socket, guild_id, channel, ranges) {
    if (shutdownRequested())
        return;
    const key = `${guild_id}:${getListId(channel)}`;
    let state = lists.get(key);
    if (!state) {
        state = { key, guild_id, channel_id: channel.id, subscribers: new Set() };
        lists.set(key, state);
        if (!guildLists.has(guild_id))
            guildLists.set(guild_id, new Set());
        guildLists.get(guild_id).add(key);
    }
    const watched = liveSubscribers(state).some((x) => x !== socket);
    const guildWatched = [...(guildLists.get(guild_id) ?? [])].some((other) => {
        const list = lists.get(other);
        return !!list && liveSubscribers(list).some((x) => x !== socket);
    });
    if (!guildWatched)
        guildMembers.delete(guild_id);
    socket.member_lists ??= {};
    socket.member_lists[guild_id] = { channel_id: channel.id, ranges, key };
    state.subscribers.add(socket);
    if (!watched)
        state.stale = "members";
    const list = (watched && state.list) || (await rebuild(state));
    if (shutdownRequested() || socket.readyState !== 1 || socket.member_lists[guild_id]?.key !== key)
        return;
    await sendListUpdate(socket, list, syncOps(list, ranges));
}
async function resyncMemberList(socket, guild_id) {
    if (shutdownRequested())
        return;
    const subscription = socket.member_lists?.[guild_id];
    if (!subscription)
        return;
    const channel = await database_1.Channel.findOne({ where: { id: subscription.channel_id, guild_id } });
    if (!channel)
        return void delete socket.member_lists[guild_id];
    const permissions = await (0, util_1.getPermission)(socket.user_id, guild_id, channel.id).catch(() => undefined);
    if (!permissions?.has("VIEW_CHANNEL"))
        return void delete socket.member_lists?.[guild_id];
    await subscribeMemberList(socket, guild_id, channel, subscription.ranges);
}
const cleanupTimer = setInterval(() => {
    for (const state of lists.values())
        if (!state.timer && !state.pending && !liveSubscribers(state).length)
            dropState(state);
}, 60_000).unref();
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    stopping = true;
    clearInterval(cleanupTimer);
    for (const state of lists.values()) {
        clearTimeout(state.timer);
        state.timer = undefined;
    }
    await Promise.allSettled([...refreshes.values(), ...broadcasts, ...[...lists.values()].map((state) => state.pending)]);
    lists.clear();
    guildLists.clear();
    guildMembers.clear();
});
async function onLazyRequest({ d }) {
    if (shutdownRequested())
        return;
    const sw = extensions_1.Stopwatch.startNew();
    instanceOf_1.check.call(this, schemas_1.LazyRequestSchema, d);
    const { guild_id, channels, members, threads, thread_member_lists } = d;
    if (threads)
        await ThreadSync_1.syncThreadList.call(this, guild_id);
    if (thread_member_lists?.length)
        await ThreadSync_1.sendThreadMemberLists.call(this, guild_id, thread_member_lists);
    if (util_1.Config.get().offload.gateway.lazyRequestUrl !== null) {
        if (await (0, gateway_1.handleOffloadedGatewayRequest)(this, util_1.Config.get().offload.gateway.lazyRequestUrl, d))
            return;
    }
    if (members) {
        const requested = members.filter((x) => typeof x === "string").slice(0, 100);
        const ids = requested.length && (await database_1.Member.exists({ where: { id: this.user_id, guild_id } }))
            ? (await database_1.Member.find({ where: { guild_id, id: (0, typeorm_1.In)(requested) }, select: { id: true } })).map((member) => member.id)
            : [];
        this.presenceSubscriptions ??= {};
        if (ids.length)
            this.presenceSubscriptions[guild_id] = new Set(ids);
        else
            delete this.presenceSubscriptions[guild_id];
        const [presences, users] = ids.length ? await Promise.all([(0, util_1.getUserPresences)(ids), database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) } })]) : [new Map(), []];
        for (const user of users) {
            const presence = presences.get(user.id);
            if (!presence)
                continue;
            await (0, gateway_1.Send)(this, {
                op: gateway_1.OPCODES.Dispatch,
                s: this.sequence++,
                t: "PRESENCE_UPDATE",
                d: { user: user.toPublicUser(), guild_id, ...presence },
            });
        }
    }
    const channel_id = Object.keys(channels || {})[0];
    if (!channel_id || this.readyState !== 1)
        return;
    const permissions = await (0, util_1.getPermission)(this.user_id, guild_id, channel_id).catch(() => undefined);
    if (!permissions?.has("VIEW_CHANNEL") || this.readyState !== 1)
        return;
    const ranges = channels[channel_id];
    if (!Array.isArray(ranges))
        throw new Error("Not a valid Array");
    const channel = await database_1.Channel.findOne({ where: { id: channel_id, guild_id } });
    if (!channel || this.readyState !== 1)
        return;
    await subscribeMemberList(this, guild_id, channel, normalizeRanges(ranges)).catch((e) => console.error(`[Gateway/${this.user_id}] member list sync failed`, e));
    console.log(`[Gateway/${this.user_id}] LAZY_REQUEST ${guild_id} ${channel_id} took ${sw.elapsed().toString()}`);
}
//# sourceMappingURL=LazyRequest.js.map