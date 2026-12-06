"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRIEND_INVITE_ACTIVE_LIMIT = exports.FRIEND_INVITE_MAX_USES = exports.FRIEND_INVITE_MAX_AGE = void 0;
exports.listFriendInvites = listFriendInvites;
exports.createFriendInvite = createFriendInvite;
exports.revokeFriendInvites = revokeFriendInvites;
exports.acceptFriendInvite = acceptFriendInvite;
const tslib_1 = require("tslib");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
exports.FRIEND_INVITE_MAX_AGE = 7 * 24 * 60 * 60;
exports.FRIEND_INVITE_MAX_USES = 5;
exports.FRIEND_INVITE_ACTIVE_LIMIT = 5;
const CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const friendInviteWhere = (user_id) => ({ inviter_id: user_id, guild_id: (0, typeorm_1.IsNull)(), channel_id: (0, typeorm_1.IsNull)() });
async function listFriendInvites(user_id) {
    await database_1.Invite.delete({ ...friendInviteWhere(user_id), expires_at: (0, typeorm_1.LessThan)(new Date()) });
    return (await database_1.Invite.find({ where: { ...friendInviteWhere(user_id), expires_at: (0, typeorm_1.MoreThan)(new Date()) }, relations: { inviter: true }, order: { created_at: "DESC" } })).filter((invite) => !invite.isExpired());
}
async function createFriendInvite(user_id) {
    const active = await listFriendInvites(user_id);
    const stale = active.slice(exports.FRIEND_INVITE_ACTIVE_LIMIT - 1);
    if (stale.length)
        await database_1.Invite.delete({ code: (0, typeorm_1.In)(stale.map((invite) => invite.code)) });
    const created_at = new Date();
    const code = Array.from(node_crypto_1.default.randomBytes(10), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
    await database_1.Invite.insert({
        code,
        temporary: false,
        uses: 0,
        max_uses: exports.FRIEND_INVITE_MAX_USES,
        max_age: exports.FRIEND_INVITE_MAX_AGE,
        created_at,
        expires_at: new Date(created_at.getTime() + exports.FRIEND_INVITE_MAX_AGE * 1000),
        inviter_id: user_id,
        flags: 0,
    });
    return database_1.Invite.findOneOrFail({ where: { code }, relations: { inviter: true } });
}
async function revokeFriendInvites(user_id) {
    const invites = await listFriendInvites(user_id);
    if (invites.length)
        await database_1.Invite.delete({ code: (0, typeorm_1.In)(invites.map((invite) => invite.code)) });
    return invites;
}
async function acceptFriendInvite(invite, user_id) {
    if (invite.isExpired()) {
        await database_1.Invite.delete({ code: invite.code });
        throw util_1.DiscordApiErrors.UNKNOWN_INVITE;
    }
    const inviter_id = invite.inviter_id;
    if (inviter_id === user_id)
        throw util_1.DiscordApiErrors.CANNOT_FRIEND_SELF;
    const [mine, theirs] = await Promise.all([
        database_1.Relationship.findOne({ where: { from_id: user_id, to_id: inviter_id } }),
        database_1.Relationship.findOne({ where: { from_id: inviter_id, to_id: user_id } }),
    ]);
    if (theirs?.type === schemas_1.RelationshipType.BLOCKED)
        throw util_1.DiscordApiErrors.FRIEND_REQUEST_BLOCKED;
    if (mine?.type === schemas_1.RelationshipType.BLOCKED)
        throw util_1.DiscordApiErrors.FRIEND_REQUEST_BLOCKED;
    if (mine?.type === schemas_1.RelationshipType.FRIEND && theirs?.type === schemas_1.RelationshipType.FRIEND)
        return { new_friend: false };
    const { maxFriends } = util_1.Config.get().limits.user;
    const [ownCount, theirCount] = await Promise.all([database_1.Relationship.count({ where: { from_id: user_id } }), database_1.Relationship.count({ where: { from_id: inviter_id } })]);
    if ((!mine && ownCount >= maxFriends) || (!theirs && theirCount >= maxFriends))
        throw util_1.DiscordApiErrors.MAXIMUM_FRIENDS.withParams(maxFriends);
    const claimed = await database_1.Invite.createQueryBuilder()
        .update()
        .set({ uses: () => "uses + 1" })
        .where("code = :code AND (max_uses = 0 OR uses < max_uses)", { code: invite.code })
        .execute();
    if (!claimed.affected)
        throw util_1.DiscordApiErrors.UNKNOWN_INVITE;
    const since = new Date();
    const befriend = (row, from_id, to_id) => Object.assign(row ?? database_1.Relationship.create({ id: util_1.Snowflake.generate(), from_id, to_id }), { type: schemas_1.RelationshipType.FRIEND, since, note: null, nickname: row?.nickname });
    const outgoing = befriend(mine, user_id, inviter_id);
    const incoming = befriend(theirs, inviter_id, user_id);
    await Promise.all([outgoing.save(), incoming.save()]);
    invite.uses++;
    if (invite.max_uses !== 0 && invite.uses >= invite.max_uses)
        await database_1.Invite.delete({ code: invite.code });
    const [me, inviter, ownPresence, inviterPresence] = await Promise.all([
        database_1.User.findOneOrFail({ where: { id: user_id } }),
        database_1.User.findOneOrFail({ where: { id: inviter_id } }),
        (0, util_1.getUserPresence)(user_id),
        (0, util_1.getUserPresence)(inviter_id),
    ]);
    outgoing.to = inviter;
    incoming.to = me;
    await Promise.all([
        (0, util_1.emitEvent)({ event: "RELATIONSHIP_ADD", data: outgoing.toPublicRelationship(), user_id }),
        (0, util_1.emitEvent)({ event: "RELATIONSHIP_ADD", data: { ...incoming.toPublicRelationship(), should_notify: true }, user_id: inviter_id }),
        (0, util_1.emitEvent)({ event: "PRESENCE_UPDATE", data: { user: inviter.toPublicUser(), ...inviterPresence }, user_id }),
        (0, util_1.emitEvent)({ event: "PRESENCE_UPDATE", data: { user: me.toPublicUser(), ...ownPresence }, user_id: inviter_id }),
    ]);
    return { new_friend: true };
}
//# sourceMappingURL=friendInvites.js.map