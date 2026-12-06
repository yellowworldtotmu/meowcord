"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinedWithInvite = exports.branchBelowInvite = exports.branchBelowUser = exports.inviteSettings = exports.serializeInvite = exports.isInviteCode = exports.newInviteCode = exports.INVITE_CODE = void 0;
exports.inviteState = inviteState;
exports.computeQuota = computeQuota;
exports.userInviteQuota = userInviteQuota;
exports.userInviteOptions = userInviteOptions;
exports.createUserInvite = createUserInvite;
exports.createStaffInvite = createStaffInvite;
exports.revokeInvite = revokeInvite;
exports.findUsableInvite = findUsableInvite;
exports.claimInvite = claimInvite;
exports.releaseInvite = releaseInvite;
exports.recordInvitedUser = recordInvitedUser;
exports.setBonusInvites = setBonusInvites;
exports.disableAccounts = disableAccounts;
exports.inviteUserSummaries = inviteUserSummaries;
exports.adminInviteRows = adminInviteRows;
exports.inviteTreeBelow = inviteTreeBelow;
exports.inviteChainAbove = inviteChainAbove;
const node_crypto_1 = require("node:crypto");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const util_1 = require("@spacebar/util");
const staffDisable_1 = require("./staffDisable");
exports.INVITE_CODE = /^[A-Za-z0-9]{6,32}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const DAY = 86_400_000;
const BRANCH_DEPTH = 32;
const BRANCH_LIMIT = 10_000;
const newInviteCode = () => Array.from({ length: 10 }, () => ALPHABET[(0, node_crypto_1.randomInt)(ALPHABET.length)]).join("");
exports.newInviteCode = newInviteCode;
const isInviteCode = (code) => typeof code === "string" && exports.INVITE_CODE.test(code);
exports.isInviteCode = isInviteCode;
function inviteState(invite, now = new Date()) {
    if (invite.revoked_at)
        return "revoked";
    if (invite.expires_at && new Date(invite.expires_at) <= now)
        return "expired";
    if (invite.max_uses > 0 && invite.uses >= invite.max_uses)
        return "used_up";
    return "active";
}
const serializeInvite = (invite, now = new Date()) => ({
    code: invite.code,
    creator_id: invite.creator_id ?? null,
    staff: !!invite.staff,
    note: invite.note ?? null,
    max_uses: invite.max_uses,
    uses: invite.uses,
    created_at: new Date(invite.created_at).toISOString(),
    expires_at: invite.expires_at ? new Date(invite.expires_at).toISOString() : null,
    revoked_at: invite.revoked_at ? new Date(invite.revoked_at).toISOString() : null,
    state: inviteState(invite, now),
});
exports.serializeInvite = serializeInvite;
const inviteSettings = () => {
    const configured = util_1.Config.get().register.instanceInvites ?? {};
    const whole = (value, fallback) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback);
    return {
        perUser: whole(configured.perUser, 3),
        minAccountAgeDays: whole(configured.minAccountAgeDays, 7),
        maxUsesPerInvite: Math.max(1, whole(configured.maxUsesPerInvite, 3)),
        maxAgeDays: whole(configured.maxAgeDays, 30),
    };
};
exports.inviteSettings = inviteSettings;
function computeQuota({ createdAt, bonus, used, reserved, now = new Date() }) {
    const { perUser, minAccountAgeDays } = (0, exports.inviteSettings)();
    const eligibleAt = new Date(new Date(createdAt).getTime() + minAccountAgeDays * DAY);
    const eligible = eligibleAt <= now;
    const total = Math.max(0, (eligible ? perUser : 0) + bonus);
    return {
        total,
        used,
        reserved,
        available: Math.max(0, total - used - reserved),
        bonus,
        eligible,
        eligible_at: eligibleAt.toISOString(),
    };
}
const reservedUses = (invites, now) => invites.filter((invite) => inviteState(invite, now) === "active" && invite.max_uses > 0).reduce((sum, invite) => sum + invite.max_uses - invite.uses, 0);
async function userInviteQuota(user, now = new Date()) {
    const [membership, usedRows, invites] = await Promise.all([
        database_1.InstanceInviteUser.findOne({ where: { user_id: user.id }, select: { user_id: true, bonus_invites: true } }),
        database_1.InstanceInvite.query(`SELECT COUNT(*) AS n FROM instance_invite_users u JOIN instance_invites i ON i.code = u.invite_code WHERE u.inviter_id = $1 AND i.staff = false`, [
            user.id,
        ]),
        database_1.InstanceInvite.find({ where: { creator_id: user.id, staff: false, revoked_at: (0, typeorm_1.IsNull)() } }),
    ]);
    return computeQuota({ createdAt: user.created_at, bonus: membership?.bonus_invites ?? 0, used: Number(usedRows[0]?.n ?? 0), reserved: reservedUses(invites, now), now });
}
function userInviteOptions(available) {
    const { maxUsesPerInvite, maxAgeDays } = (0, exports.inviteSettings)();
    return {
        max_uses: Math.min(maxUsesPerInvite, available),
        max_age_seconds: maxAgeDays * 86_400,
    };
}
async function createUserInvite(user, request) {
    const { maxUsesPerInvite, maxAgeDays } = (0, exports.inviteSettings)();
    const maxUses = request.max_uses ?? 1;
    if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > maxUsesPerInvite)
        throw new HTTPError_1.HTTPError(`An invite can let between 1 and ${maxUsesPerInvite} people join`, 400);
    const maxAgeSeconds = request.max_age_seconds ?? Math.min(7, maxAgeDays || 7) * 86_400;
    if (!Number.isInteger(maxAgeSeconds) || maxAgeSeconds < 0)
        throw new HTTPError_1.HTTPError("Choose how long the invite lasts", 400);
    if (maxAgeSeconds === 0 && maxAgeDays > 0)
        throw new HTTPError_1.HTTPError(`Invites expire after at most ${maxAgeDays} days`, 400);
    if (maxAgeSeconds !== 0 && (maxAgeSeconds < 3600 || (maxAgeDays > 0 && maxAgeSeconds > maxAgeDays * 86_400)))
        throw new HTTPError_1.HTTPError(`Invites last between 1 hour and ${maxAgeDays} days`, 400);
    return database_1.InstanceInvite.getRepository().manager.transaction(async (manager) => {
        await (0, Sql_1.lockTransaction)(manager, `instance-invites:${user.id}`);
        const quota = await userInviteQuota(user);
        if (!quota.eligible && quota.total === 0)
            throw new HTTPError_1.HTTPError(`You can invite people once your account is ${(0, exports.inviteSettings)().minAccountAgeDays} days old`, 403);
        if (quota.available < maxUses)
            throw new HTTPError_1.HTTPError(quota.available ? `You have ${quota.available} ${quota.available === 1 ? "invite" : "invites"} left` : "You have no invites left", 403);
        const now = new Date();
        const invite = manager.create(database_1.InstanceInvite, {
            code: (0, exports.newInviteCode)(),
            creator_id: user.id,
            staff: false,
            note: null,
            max_uses: maxUses,
            uses: 0,
            created_at: now,
            expires_at: maxAgeSeconds ? new Date(now.getTime() + maxAgeSeconds * 1000) : null,
            revoked_at: null,
            revoked_by: null,
        });
        await manager.save(invite);
        return invite;
    });
}
async function createStaffInvite(creatorId, request) {
    const maxUses = request.max_uses ?? 1;
    if (!Number.isInteger(maxUses) || maxUses < 0 || maxUses > 10_000)
        throw new HTTPError_1.HTTPError("Uses must be between 0 (unlimited) and 10000", 400);
    const maxAgeSeconds = request.max_age_seconds ?? 0;
    if (!Number.isInteger(maxAgeSeconds) || maxAgeSeconds < 0 || maxAgeSeconds > 365 * 86_400)
        throw new HTTPError_1.HTTPError("Expiry must be between 0 (never) and 365 days", 400);
    const now = new Date();
    return database_1.InstanceInvite.create({
        code: (0, exports.newInviteCode)(),
        creator_id: creatorId,
        staff: true,
        note: request.note?.trim().slice(0, 200) || null,
        max_uses: maxUses,
        uses: 0,
        created_at: now,
        expires_at: maxAgeSeconds ? new Date(now.getTime() + maxAgeSeconds * 1000) : null,
        revoked_at: null,
        revoked_by: null,
    }).save();
}
async function revokeInvite(code, actorId) {
    await database_1.InstanceInvite.update({ code, revoked_at: (0, typeorm_1.IsNull)() }, { revoked_at: new Date(), revoked_by: actorId });
}
async function findUsableInvite(code, now = new Date()) {
    if (!(0, exports.isInviteCode)(code))
        return null;
    const invite = await database_1.InstanceInvite.findOne({ where: { code } });
    if (!invite || inviteState(invite, now) !== "active")
        return null;
    if (invite.creator_id) {
        const creator = await database_1.User.findOne({ where: { id: invite.creator_id }, select: { id: true, username: true, global_name: true, disabled: true, deleted: true } });
        if (!creator || creator.disabled || creator.deleted)
            return null;
        return { invite, creator };
    }
    return { invite, creator: null };
}
async function claimInvite(code) {
    if (!(0, exports.isInviteCode)(code))
        return null;
    const rows = await database_1.InstanceInvite.query((0, Sql_1.sqlReturning)(`UPDATE instance_invites SET uses = uses + 1
            WHERE code = $1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ${(0, Sql_1.sqlNow)()}) AND (max_uses = 0 OR uses < max_uses)
            AND (creator_id IS NULL OR NOT EXISTS (SELECT 1 FROM users WHERE users.id = instance_invites.creator_id AND (users.disabled = true OR users.deleted = true)))
            RETURNING code, creator_id`), [code]);
    const row = rows[0];
    return row ? { code: row.code, creator_id: row.creator_id === null || row.creator_id === undefined ? null : String(row.creator_id) } : null;
}
async function releaseInvite(code) {
    await database_1.InstanceInvite.query(`UPDATE instance_invites SET uses = uses - 1 WHERE code = $1 AND uses > 0`, [code]);
}
async function recordInvitedUser(userId, claimed) {
    await database_1.InstanceInviteUser.insert({ user_id: userId, invite_code: claimed.code, inviter_id: claimed.creator_id, joined_at: new Date(), bonus_invites: 0 });
}
async function setBonusInvites(userId, bonus) {
    if (!Number.isInteger(bonus) || bonus < -1000 || bonus > 10_000)
        throw new HTTPError_1.HTTPError("Extra invites must be a whole number between -1000 and 10000", 400);
    await database_1.InstanceInviteUser.upsert({ user_id: userId, bonus_invites: bonus }, ["user_id"]);
}
const chunks = (items, size = 500) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, index * size + size));
async function branchFrom(anchor, parameters) {
    const rows = await database_1.InstanceInviteUser.query(`WITH RECURSIVE branch(user_id, depth) AS (
            ${anchor}
            UNION
            SELECT u.user_id, b.depth + 1 FROM instance_invite_users u JOIN branch b ON u.inviter_id = b.user_id WHERE b.depth < ${BRANCH_DEPTH}
        ) SELECT DISTINCT user_id FROM branch LIMIT ${BRANCH_LIMIT}`, parameters);
    return rows.map((row) => String(row.user_id));
}
const branchBelowUser = (userId) => branchFrom(`SELECT user_id, 1 FROM instance_invite_users WHERE inviter_id = $1`, [userId]);
exports.branchBelowUser = branchBelowUser;
const branchBelowInvite = (code) => branchFrom(`SELECT user_id, 1 FROM instance_invite_users WHERE invite_code = $1`, [code]);
exports.branchBelowInvite = branchBelowInvite;
const joinedWithInvite = async (code) => (await database_1.InstanceInviteUser.find({ where: { invite_code: code }, select: { user_id: true } })).map((row) => String(row.user_id));
exports.joinedWithInvite = joinedWithInvite;
async function disableAccounts(ids, actorId) {
    const candidates = [...new Set(ids)].filter((id) => id !== actorId);
    const users = (await Promise.all(chunks(candidates).map((part) => database_1.User.find({ where: { id: (0, typeorm_1.In)(part) }, select: { id: true, rights: true, disabled: true } })))).flat();
    const snap = await (0, util_1.loadStaffRoles)();
    const protectedIds = users.filter((user) => (0, util_1.isStaffAccount)(user, snap)).map((user) => user.id);
    const targets = users.filter((user) => !protectedIds.includes(user.id)).map((user) => user.id);
    const now = new Date();
    for (const part of chunks(targets)) {
        await database_1.User.update({ id: (0, typeorm_1.In)(part) }, (0, staffDisable_1.staffDisableColumns)());
        await database_1.InstanceInvite.update({ creator_id: (0, typeorm_1.In)(part), revoked_at: (0, typeorm_1.IsNull)() }, { revoked_at: now, revoked_by: actorId });
        const sessions = await database_1.Session.find({ where: { user_id: (0, typeorm_1.In)(part) }, select: { session_id: true } });
        await database_1.Session.delete({ user_id: (0, typeorm_1.In)(part) });
        await Promise.all(sessions.map((session) => (0, util_1.emitEvent)({ session_id: session.session_id, event: "SB_SESSION_REMOVE", origin: "Account disabled" })));
    }
    return { disabled: targets.length, skipped: protectedIds.length + (ids.includes(actorId) ? 1 : 0) };
}
async function inviteUserSummaries(ids) {
    const unique = [...new Set(ids.filter(Boolean))];
    if (!unique.length)
        return new Map();
    const users = (await Promise.all(chunks(unique).map((part) => database_1.User.find({
        where: { id: (0, typeorm_1.In)(part) },
        select: { id: true, username: true, global_name: true, avatar: true, disabled: true, created_at: true, discriminator: true },
    })))).flat();
    return new Map(users.map((user) => [
        user.id,
        {
            id: user.id,
            username: user.username,
            global_name: user.global_name ?? null,
            avatar: user.avatar ?? null,
            disabled: !!user.disabled,
            created_at: new Date(user.created_at).toISOString(),
        },
    ]));
}
async function adminInviteRows(invites, now = new Date()) {
    const codes = invites.map((invite) => invite.code);
    const joined = codes.length ? await database_1.InstanceInviteUser.find({ where: { invite_code: (0, typeorm_1.In)(codes) }, select: { user_id: true, invite_code: true } }) : [];
    const creators = await inviteUserSummaries(invites.map((invite) => invite.creator_id ?? "").filter(Boolean));
    return invites.map((invite) => ({
        ...(0, exports.serializeInvite)(invite, now),
        creator: invite.creator_id ? (creators.get(String(invite.creator_id)) ?? null) : null,
        joined: joined.filter((row) => row.invite_code === invite.code).length,
    }));
}
async function inviteTreeBelow(userId, maxDepth = 8, limit = 500) {
    const rows = await database_1.InstanceInviteUser.query(`WITH RECURSIVE branch(user_id, inviter_id, invite_code, joined_at, depth) AS (
            SELECT user_id, inviter_id, invite_code, joined_at, 1 FROM instance_invite_users WHERE inviter_id = $1
            UNION
            SELECT u.user_id, u.inviter_id, u.invite_code, u.joined_at, b.depth + 1 FROM instance_invite_users u JOIN branch b ON u.inviter_id = b.user_id WHERE b.depth < ${Math.min(maxDepth, BRANCH_DEPTH)}
        ) SELECT user_id, inviter_id, invite_code, joined_at, depth FROM branch ORDER BY depth, joined_at LIMIT ${limit}`, [userId]);
    const people = await inviteUserSummaries(rows.map((row) => String(row.user_id)));
    const nodes = new Map();
    const roots = [];
    for (const row of rows) {
        const id = String(row.user_id);
        const node = {
            user: people.get(id) ?? { id },
            invite_code: row.invite_code,
            joined_at: row.joined_at ? new Date(row.joined_at).toISOString() : null,
            children: [],
        };
        nodes.set(id, node);
        const parent = String(row.inviter_id) === userId ? null : nodes.get(String(row.inviter_id));
        (parent ? parent.children : roots).push(node);
    }
    return { tree: roots, shown: rows.length };
}
async function inviteChainAbove(userId, maxDepth = BRANCH_DEPTH) {
    const chain = [];
    let current = userId;
    const seen = new Set([userId]);
    while (chain.length < maxDepth) {
        const row = await database_1.InstanceInviteUser.findOne({ where: { user_id: current } });
        if (!row)
            break;
        chain.push({ user_id: String(row.user_id), inviter_id: row.inviter_id ? String(row.inviter_id) : null, invite_code: row.invite_code, joined_at: row.joined_at });
        if (!row.inviter_id || seen.has(String(row.inviter_id)))
            break;
        current = String(row.inviter_id);
        seen.add(current);
    }
    return chain;
}
//# sourceMappingURL=instanceInvites.js.map