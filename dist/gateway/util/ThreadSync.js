"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncThreadList = syncThreadList;
exports.sendThreadMemberLists = sendThreadMemberLists;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Constants_1 = require("./Constants");
const Send_1 = require("./Send");
const synced = new WeakMap();
async function syncThreadList(guild_id) {
    const done = synced.get(this) ?? new Set();
    synced.set(this, done);
    if (done.has(guild_id))
        return;
    if (!(await database_1.Member.exists({ where: { id: this.user_id, guild_id } })))
        return;
    done.add(guild_id);
    const threads = (await database_1.Channel.find({
        where: {
            guild_id,
            type: (0, typeorm_1.In)([schemas_1.ChannelType.GUILD_NEWS_THREAD, schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD]),
        },
    })).filter((t) => !t.thread_metadata?.archived);
    const members = threads.length
        ? await database_1.ThreadMember.find({
            where: { user_id: this.user_id, id: (0, typeorm_1.In)(threads.map((t) => t.id)) },
        })
        : [];
    const joined = new Set(members.map((m) => m.id));
    const parentPerms = new Map();
    const visible = [];
    for (const thread of threads) {
        if (!thread.parent_id)
            continue;
        if (!parentPerms.has(thread.parent_id))
            parentPerms.set(thread.parent_id, await (0, util_1.getPermission)(this.user_id, guild_id, thread.parent_id).catch(() => new util_1.Permissions(0)));
        const perms = parentPerms.get(thread.parent_id);
        if (!perms.has("VIEW_CHANNEL"))
            continue;
        if (thread.type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD && !joined.has(thread.id) && !perms.has("MANAGE_THREADS"))
            continue;
        visible.push(thread);
    }
    const lastIds = visible.map((t) => t.last_message_id).filter((id) => !!id);
    const recent = lastIds.length
        ? await database_1.Message.find({
            where: { id: (0, typeorm_1.In)(lastIds) },
            relations: { author: true, attachments: true, sticker_items: true },
        })
        : [];
    await (0, Send_1.Send)(this, {
        op: Constants_1.OPCODES.Dispatch,
        t: "THREAD_LIST_SYNC",
        s: this.sequence++,
        d: {
            guild_id,
            threads: visible.map((t) => t.toJSON()),
            members: members.filter((m) => visible.some((t) => t.id === m.id)).map((m) => m.toJSON()),
            most_recent_messages: recent.map((m) => m.toPublicJSON(this.user_id)),
        },
    });
}
async function sendThreadMemberLists(guild_id, thread_ids) {
    for (const thread_id of thread_ids.slice(0, 10)) {
        const thread = await database_1.Channel.findOne({ where: { id: thread_id, guild_id } });
        if (!thread?.isThread() || !thread.parent_id)
            continue;
        const perms = await (0, util_1.getPermission)(this.user_id, guild_id, thread.parent_id).catch(() => new util_1.Permissions(0));
        if (!perms.has("VIEW_CHANNEL"))
            continue;
        if (thread.isPrivateThread() && !perms.has("MANAGE_THREADS") && !(await database_1.ThreadMember.existsBy({ id: thread.id, user_id: this.user_id })))
            continue;
        const threadMembers = await database_1.ThreadMember.find({ where: { id: thread.id }, take: 100 });
        const userIds = threadMembers.map((m) => m.user_id);
        const [members, sessions] = await Promise.all([
            userIds.length
                ? database_1.Member.find({
                    where: { guild_id, id: (0, typeorm_1.In)(userIds) },
                    relations: { user: true, roles: true },
                })
                : Promise.resolve([]),
            userIds.length ? database_1.Session.find({ where: { user_id: (0, typeorm_1.In)(userIds) } }) : Promise.resolve([]),
        ]);
        const memberById = new Map(members.map((m) => [m.id, m]));
        await (0, Send_1.Send)(this, {
            op: Constants_1.OPCODES.Dispatch,
            t: "THREAD_MEMBER_LIST_UPDATE",
            s: this.sequence++,
            d: {
                guild_id,
                thread_id: thread.id,
                members: threadMembers.flatMap((tm) => {
                    const member = memberById.get(tm.user_id);
                    if (!member)
                        return [];
                    const session = (0, util_1.getMostRelevantSession)(sessions.filter((x) => x.user_id === tm.user_id));
                    return [
                        {
                            ...tm.toJSON(),
                            member: {
                                ...member.toPublicMember(),
                                roles: member.roles.filter((r) => r.id !== guild_id).map((r) => r.id),
                            },
                            presence: session
                                ? {
                                    user: { id: tm.user_id },
                                    guild_id,
                                    status: session.getPublicStatus(),
                                    activities: session.activities ?? [],
                                    client_status: session.client_status ?? {},
                                }
                                : null,
                        },
                    ];
                }),
            },
        });
    }
}
//# sourceMappingURL=ThreadSync.js.map