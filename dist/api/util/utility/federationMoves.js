"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ownMoveSummary = exports.ownMoveStatements = exports.authorshipAliases = exports.aliasCanonical = exports.normalizeMoved = exports.movedTo = exports.isOwnInstanceId = exports.resolveInstanceId = exports.instanceAliases = exports.ownPreviousIds = void 0;
exports.refreshAliases = refreshAliases;
exports.bridgeFor = bridgeFor;
exports.rememberKeys = rememberKeys;
exports.knownKey = knownKey;
exports.prepareOwnMoves = prepareOwnMoves;
exports.runMove = runMove;
exports.learnRegistryMoves = learnRegistryMoves;
exports.resumeMoves = resumeMoves;
exports.receiveDirectMove = receiveDirectMove;
exports.applyMoveManually = applyMoveManually;
exports.listMoves = listMoves;
exports.announceOwnMoves = announceOwnMoves;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const util_1 = require("@spacebar/util");
const federation_1 = require("./federation");
const federationIds_1 = require("./federationIds");
const federationMirrors_1 = require("./federationMirrors");
const federationNetwork_1 = require("./federationNetwork");
const federationQuota_1 = require("./federationQuota");
const federationEvents_1 = require("./federationEvents");
const BATCH = 500;
const MAX_MOVES_PER_REFRESH = 20;
const ANNOUNCE_CONCURRENCY = 4;
const ANNOUNCE_TARGETS = 500;
const RETIRED_SHOWN = 50;
const REEVALUATE_AFTER = 60 * 60 * 1000;
const reevaluated = new Map();
const emptyCounts = () => ({
    objects: 0,
    users: 0,
    guilds: 0,
    channels: 0,
    merged_users: 0,
    merged_guilds: 0,
    merged_channels: 0,
    merged_other: 0,
    blocks: 0,
    verified_guilds: 0,
    outbox: 0,
    inbox_events: 0,
    deliveries: 0,
    former_recipients: 0,
    e2ee_keys: 0,
    peers: 0,
    config_peers: 0,
    retired: [],
});
let aliases = new Map();
let ownStatements = [];
let chain = Promise.resolve();
const lastAnnounce = new Map();
const serial = (work) => {
    const run = chain.then(work, work);
    chain = run.catch(() => undefined);
    return run;
};
const ownPreviousIds = () => (0, util_1.cleanPreviousIds)(util_1.Config.get().federation.previousIds ?? [], (0, federation_1.instanceId)());
exports.ownPreviousIds = ownPreviousIds;
const instanceAliases = () => aliases;
exports.instanceAliases = instanceAliases;
const resolveInstanceId = (id) => {
    const own = (0, federation_1.instanceId)();
    if (own && (0, exports.ownPreviousIds)().includes(id))
        return own;
    return (0, util_1.resolveInstance)(id, aliases);
};
exports.resolveInstanceId = resolveInstanceId;
const isOwnInstanceId = (id) => !!id && (id === (0, federation_1.instanceId)() || (0, exports.ownPreviousIds)().includes(id));
exports.isOwnInstanceId = isOwnInstanceId;
const movedTo = (id) => {
    const target = (0, util_1.resolveInstance)(id, aliases);
    return target !== id ? target : null;
};
exports.movedTo = movedTo;
const mapping = () => (aliases.size || (0, exports.ownPreviousIds)().length ? (instance) => (0, exports.resolveInstanceId)(instance) : null);
const normalizeMoved = (value) => {
    const map = mapping();
    return map ? (0, util_1.mapCanonicals)(value, map) : value;
};
exports.normalizeMoved = normalizeMoved;
const aliasCanonical = (canonical) => {
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    if (!parsed)
        return canonical;
    const target = (0, exports.resolveInstanceId)(parsed.instance);
    return target === parsed.instance ? canonical : `@${parsed.id}@${target}`;
};
exports.aliasCanonical = aliasCanonical;
const authorshipAliases = () => {
    const own = (0, federation_1.instanceId)();
    const reverse = [...aliases.keys()].map((from) => [(0, util_1.resolveInstance)(from, aliases), from]);
    if (own)
        for (const previous of (0, exports.ownPreviousIds)())
            reverse.push([own, previous]);
    if (!reverse.length)
        return undefined;
    return {
        resolve: exports.aliasCanonical,
        variants: (message) => {
            const text = JSON.stringify(message);
            return reverse
                .filter(([current]) => text.includes(`@${current}`))
                .slice(0, 4)
                .map(([current, previous]) => (0, util_1.mapCanonicals)(message, (instance) => (instance === current ? previous : instance)));
        },
    };
};
exports.authorshipAliases = authorshipAliases;
async function refreshAliases() {
    const rows = await database_1.FederationMove.find({ where: { status: "applied" }, select: { id: true, from_id: true, to_id: true, at: true } });
    aliases = (0, util_1.moveAliases)(rows.map((row) => ({ from: row.from_id, to: row.to_id, at: row.at })));
    return aliases;
}
async function bridgeFor(id) {
    const move = await database_1.FederationMove.findOne({ where: { to_id: id, status: "applied" }, order: { at: "DESC" } });
    return move?.public_key ? { from: move.from_id, public_key: move.public_key } : null;
}
async function rememberKeys(entries, source) {
    const wanted = entries.filter((entry) => !!entry.public_key && (0, util_1.isInstanceId)(entry.instance));
    if (!wanted.length)
        return;
    const existing = new Map((await database_1.FederationInstanceKey.find({ where: { instance: (0, typeorm_1.In)(wanted.map((entry) => entry.instance)) } })).map((row) => [row.instance, row]));
    for (const entry of wanted) {
        const row = existing.get(entry.instance);
        if (row?.public_key === entry.public_key)
            continue;
        await database_1.FederationInstanceKey.save(database_1.FederationInstanceKey.create({ instance: entry.instance, public_key: entry.public_key, source, seen_at: new Date() }));
    }
}
async function knownKey(instance) {
    const row = await database_1.FederationInstanceKey.findOne({ where: { instance } });
    if (row)
        return row.public_key;
    const peer = await database_1.FederationPeer.findOne({ where: { id: instance }, select: { id: true, public_key: true } });
    return peer?.public_key ?? null;
}
const statementState = (from) => `move:${from}`;
async function prepareOwnMoves() {
    const own = (0, federation_1.instanceId)();
    if (!own || !util_1.FederationKey.ready) {
        ownStatements = [];
        return ownStatements;
    }
    const statements = [];
    for (const from of (0, exports.ownPreviousIds)()) {
        const row = (await database_1.FederationState.findOne({ where: { id: statementState(from) } })) ?? database_1.FederationState.create({ id: statementState(from) });
        const stored = row.document ? JSON.parse(row.document) : null;
        const statement = stored ? (0, util_1.readMoveStatement)(stored) : null;
        if (stored && statement?.to === own && statement.public_key === util_1.FederationKey.publicKey) {
            statements.push(stored);
            continue;
        }
        const envelope = (0, util_1.signMoveStatement)({ from, to: own, at: new Date(), publicKey: util_1.FederationKey.publicKey, privateKey: util_1.FederationKey.privateKey });
        row.document = JSON.stringify(envelope);
        row.issued_at = new Date();
        await row.save();
        statements.push(envelope);
    }
    ownStatements = statements;
    return statements;
}
const ownMoveStatements = () => ownStatements;
exports.ownMoveStatements = ownMoveStatements;
const parseCounts = (value) => {
    if (!value)
        return null;
    try {
        return { ...emptyCounts(), ...JSON.parse(value) };
    }
    catch {
        return null;
    }
};
const storeMove = async (fields) => {
    const existing = await database_1.FederationMove.findOne({ where: { from_id: fields.from_id, to_id: fields.to_id, at: fields.at } });
    if (existing) {
        Object.assign(existing, fields, { id: existing.id });
        return existing.save();
    }
    return database_1.FederationMove.create({ id: util_1.Snowflake.generate(), created_at: new Date(), ...fields }).save();
};
async function evaluate(candidate, source, document) {
    const own = (0, federation_1.instanceId)();
    const previous = (0, exports.ownPreviousIds)();
    const base = { from_id: candidate.from, to_id: candidate.to, at: candidate.at, source, proof: candidate.proof ? JSON.stringify(candidate.proof) : null };
    if (own && candidate.to === own && previous.includes(candidate.from))
        return storeMove({ ...base, status: "applied", detail: "This is this instance's own move, so nothing here needs rewriting.", applied_at: new Date() });
    const recorded = await knownKey(candidate.from);
    if (recorded && candidate.registryKey && recorded !== candidate.registryKey)
        return storeMove({
            ...base,
            status: "refused",
            detail: `The registry names a different key for ${candidate.from} than the one this instance has on record.`,
            previous_key: recorded,
        });
    const known = recorded ?? candidate.registryKey;
    const proof = (0, util_1.verifyMoveProof)({ from: candidate.from, to: candidate.to, proof: candidate.proof, knownKey: known });
    const listedFrom = source === "registry" && !!document?.instances.some((instance) => instance.id === candidate.from && instance.state === "active");
    const targetKey = document?.instances.find((instance) => instance.id === candidate.to)?.public_key ?? (await knownKey(candidate.to));
    const refusal = (0, util_1.moveRefusal)(candidate, { ownId: own, previousIds: previous, listedFrom, targetKey, newKey: proof.ok ? proof.newKey : null });
    if (refusal)
        return storeMove({ ...base, status: "refused", detail: refusal.detail, previous_key: known });
    if (!proof.ok)
        return storeMove({ ...base, status: "unverified", detail: `This instance couldn't confirm the move: ${proof.reason}.`, previous_key: known });
    const rotated = proof.newKey !== known;
    if (rotated && !(source === "registry" && candidate.review === "admin"))
        return storeMove({
            ...base,
            status: "unverified",
            detail: `${candidate.to} uses a new key. A key change during a move needs a registry admin's review or an admin of this instance pressing Apply.`,
            proof_kind: proof.kind,
            previous_key: known,
            public_key: proof.newKey,
        });
    const move = await storeMove({ ...base, status: "pending", detail: null, proof_kind: proof.kind, previous_key: known, public_key: proof.newKey });
    return runMove(move);
}
function runMove(move) {
    return serial(async () => {
        const claimed = await (0, database_1.withJobLease)(`federation-move:${move.id}`, async () => {
            const current = await database_1.FederationMove.findOne({ where: { id: move.id }, select: { id: true, status: true } });
            if (current?.status === "applied" || current?.status === "refused")
                return null;
            await database_1.FederationMove.update({ id: move.id }, { status: "running" });
            const counts = await rewrite(move.from_id, move.to_id, move.public_key).catch((error) => {
                console.error(`[Federation] Moving ${move.from_id} to ${move.to_id} failed:`, error);
                return error;
            });
            if (counts instanceof Error)
                Object.assign(move, { status: "pending", detail: `The rewrite stopped: ${counts.message.slice(0, 500)}. It runs again on the next registry check.` });
            else {
                Object.assign(move, { status: "applied", applied_at: new Date(), counts: JSON.stringify(counts), detail: null });
                console.log(`[Federation] ${move.from_id} moved to ${move.to_id}. Rewrote ${summarize(counts)}.`);
            }
            await move.save();
            await refreshAliases();
            return move;
        });
        if (claimed.held && claimed.value)
            return claimed.value;
        return (await database_1.FederationMove.findOne({ where: { id: move.id } })) ?? move;
    });
}
const summarize = (counts) => `${counts.objects} id mappings, ${counts.users} shadow users, ${counts.guilds} mirror servers, ${counts.channels} mirror channels and ${counts.outbox} queued events`;
const transaction = (work) => database_1.FederatedObject.getRepository().manager.transaction(work);
async function rewrite(from, to, newKey) {
    const counts = emptyCounts();
    const losers = [];
    for (;;) {
        const rows = await database_1.FederatedObject.find({ where: { instance: from }, order: { canonical: "ASC" }, take: BATCH });
        if (!rows.length)
            break;
        await transaction(async (manager) => {
            const targets = rows.map((row) => (0, util_1.renameCanonical)(row.canonical, from, to));
            const clashes = new Map((await manager.find(database_1.FederatedObject, { where: { canonical: (0, typeorm_1.In)(targets) } })).map((row) => [row.canonical, row]));
            for (const [index, row] of rows.entries()) {
                const target = targets[index];
                const clash = clashes.get(target);
                if (clash && clash.local_id !== row.local_id) {
                    losers.push({ winner: row.local_id, loser: clash.local_id });
                    await manager.delete(database_1.FederatedObject, { canonical: target });
                }
                await manager.update(database_1.FederatedObject, { canonical: row.canonical }, { canonical: target, instance: to });
                counts.objects++;
            }
        });
    }
    for (let offset = 0; offset < losers.length; offset += BATCH)
        await mergeLosers(losers.slice(offset, offset + BATCH), to, counts);
    for (;;) {
        const users = await database_1.User.find({ where: { federated_instance: from }, select: { id: true, username: true }, take: BATCH });
        if (!users.length)
            break;
        await transaction(async (manager) => {
            for (const user of users)
                await manager.update(database_1.User, { id: user.id }, { username: (0, util_1.renamedHandle)(user.username, from, to), federated_instance: to });
        });
        counts.users += users.length;
    }
    counts.guilds = await renameColumn(database_1.Guild, "federated_instance", from, to);
    counts.channels = await renameColumn(database_1.Channel, "federated_instance", from, to);
    counts.former_recipients = await renameColumn(database_1.FormerRecipient, "host_instance", from, to);
    counts.blocks = await copyBlocks(from, to);
    counts.verified_guilds = await moveVerifiedGuilds(from, to);
    counts.inbox_events = await moveInboxEvents(from, to);
    counts.e2ee_keys = (await database_1.FederatedE2eeKeys.delete({ instance: from })).affected ?? 0;
    counts.outbox = await moveOutbox(from, to);
    counts.deliveries = await mergeDelivery(from, to);
    counts.peers = (await database_1.FederationPeer.delete({ id: from })).affected ?? 0;
    counts.config_peers = await renameConfigPeer(from, to);
    if (newKey)
        await rememberKeys([{ instance: to, public_key: newKey }], "move");
    (0, federationIds_1.clearMappingCaches)();
    (0, federationMirrors_1.clearMirrorCache)();
    (0, federationEvents_1.invalidateFederationCaches)();
    (0, federationQuota_1.forgetQuotaCounts)();
    (0, federationNetwork_1.invalidateTrust)();
    (0, federation_1.invalidateDirectory)();
    (0, federationEvents_1.retargetQueue)(from, to, counts.outbox);
    return counts;
}
async function renameColumn(entity, column, from, to) {
    let total = 0;
    const key = entity === database_1.FormerRecipient ? ["channel_id", "user_id"] : ["id"];
    for (;;) {
        const rows = await entity
            .getRepository()
            .createQueryBuilder("row")
            .select(key.map((name) => `row.${name}`))
            .where(`row.${column} = :from`, { from })
            .take(BATCH)
            .getMany()
            .then((list) => list);
        if (!rows.length)
            break;
        await transaction(async (manager) => {
            for (const row of rows)
                await manager.update(entity, Object.fromEntries(key.map((name) => [name, row[name]])), { [column]: to });
        });
        total += rows.length;
    }
    return total;
}
async function copyBlocks(from, to) {
    const blocks = await database_1.FederationBlock.find();
    const existing = new Set(blocks.map((block) => `${block.kind}:${block.target}`));
    let copied = 0;
    for (const block of blocks) {
        const target = block.kind === "instance" ? (block.target === from ? to : null) : (0, util_1.renameCanonical)(block.target, from, to);
        if (!target || target === block.target || existing.has(`${block.kind}:${target}`))
            continue;
        await database_1.FederationBlock.insert({
            id: util_1.Snowflake.generate(),
            kind: block.kind,
            target,
            reason: `${block.reason}${block.reason ? " " : ""}(carried over from ${block.target} when ${from} moved to ${to})`.slice(0, 1000),
            created_at: new Date(),
            created_by: block.created_by,
        });
        existing.add(`${block.kind}:${target}`);
        copied++;
    }
    return copied;
}
async function moveVerifiedGuilds(from, to) {
    const rows = await database_1.FederationVerifiedGuild.find({ where: { instance: from } });
    for (const row of rows) {
        const id = (0, util_1.renameCanonical)(row.id, from, to);
        await transaction(async (manager) => {
            if (await manager.findOne(database_1.FederationVerifiedGuild, { where: { id } }))
                await manager.delete(database_1.FederationVerifiedGuild, { id: row.id });
            else
                await manager.update(database_1.FederationVerifiedGuild, { id: row.id }, { id, instance: to });
        });
    }
    return rows.length;
}
async function moveInboxEvents(from, to) {
    let total = 0;
    for (;;) {
        const rows = await database_1.FederationInboxEvent.find({ where: { sender: from }, take: BATCH * 4 });
        if (!rows.length)
            break;
        await transaction(async (manager) => {
            const taken = new Set((await manager.find(database_1.FederationInboxEvent, { where: { sender: to, event_id: (0, typeorm_1.In)(rows.map((row) => row.event_id)) }, select: { event_id: true } })).map((row) => row.event_id));
            const duplicate = rows.filter((row) => taken.has(row.event_id)).map((row) => row.event_id);
            const unique = rows.filter((row) => !taken.has(row.event_id)).map((row) => row.event_id);
            if (duplicate.length)
                await manager.delete(database_1.FederationInboxEvent, { sender: from, event_id: (0, typeorm_1.In)(duplicate) });
            if (unique.length)
                await manager.update(database_1.FederationInboxEvent, { sender: from, event_id: (0, typeorm_1.In)(unique) }, { sender: to });
        });
        total += rows.length;
    }
    return total;
}
async function moveOutbox(from, to) {
    let total = 0;
    for (;;) {
        const rows = await database_1.FederationOutboxEvent.find({ where: { instance: from }, order: { id: "ASC" }, take: BATCH });
        if (!rows.length)
            break;
        await transaction(async (manager) => {
            for (const row of rows) {
                const wire = (() => {
                    try {
                        return JSON.stringify((0, util_1.mapCanonicals)(JSON.parse(row.wire), (instance) => (instance === from ? to : instance)));
                    }
                    catch {
                        return row.wire;
                    }
                })();
                await manager.update(database_1.FederationOutboxEvent, { id: row.id }, { instance: to, wire });
            }
        });
        total += rows.length;
    }
    return total;
}
async function mergeDelivery(from, to) {
    return transaction(async (manager) => {
        const [old] = (await manager.query((0, Sql_1.sqlReturning)(`DELETE FROM "federation_deliveries" WHERE "instance" = $1 RETURNING "delivered", "dropped", "queued", "last_success_at"`), [from]));
        if (!old)
            return 0;
        await database_1.FederationDelivery.addCounts(to, { delivered: Number(old.delivered ?? 0), dropped: Number(old.dropped ?? 0), queued: Number(old.queued ?? 0) }, {}, manager);
        if (old.last_success_at)
            await manager.query(`UPDATE "federation_deliveries" SET "last_success_at" = $2 WHERE "instance" = $1 AND "last_success_at" IS NULL`, [to, old.last_success_at]);
        return 1;
    });
}
async function renameConfigPeer(from, to) {
    const { federation } = util_1.Config.get();
    if (!federation.peers.includes(from))
        return 0;
    federation.peers = [...new Set(federation.peers.map((peer) => (peer === from ? to : peer)))];
    await util_1.Config.set({ federation });
    return 1;
}
async function mergeLosers(pairs, to, counts) {
    const ids = pairs.map((pair) => pair.loser);
    const [users, guilds, channels] = await Promise.all([
        database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, federated_instance: true } }),
        database_1.Guild.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, federated_instance: true } }),
        database_1.Channel.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, guild_id: true, federated_instance: true } }),
    ]);
    const kinds = new Map([
        ...users.filter((row) => row.federated_instance).map((row) => [row.id, "user"]),
        ...guilds.filter((row) => row.federated_instance).map((row) => [row.id, "guild"]),
        ...channels.filter((row) => row.federated_instance && !row.guild_id).map((row) => [row.id, "private_channel"]),
    ]);
    for (const pair of pairs) {
        const kind = kinds.get(pair.loser) ?? "other";
        if (counts.retired.length < RETIRED_SHOWN)
            counts.retired.push({ ...pair, kind });
        if (kind === "user") {
            await mergeUser(pair.winner, pair.loser, to);
            counts.merged_users++;
        }
        else if (kind === "guild") {
            await mergeGuild(pair.winner, pair.loser);
            counts.merged_guilds++;
        }
        else if (kind === "private_channel") {
            await mergePrivateChannel(pair.winner, pair.loser);
            counts.merged_channels++;
        }
        else
            counts.merged_other++;
    }
}
async function mergeUser(winner, loser, to) {
    await transaction(async (manager) => {
        await manager.query(`UPDATE "members" SET "id" = $1 WHERE "id" = $2 AND "guild_id" NOT IN (SELECT "guild_id" FROM "members" WHERE "id" = $1)`, [winner, loser]);
        await manager.query(`DELETE FROM "members" WHERE "id" = $1`, [loser]);
        await manager.query(`UPDATE "recipients" SET "user_id" = $1 WHERE "user_id" = $2 AND "channel_id" NOT IN (SELECT "channel_id" FROM "recipients" WHERE "user_id" = $1)`, [
            winner,
            loser,
        ]);
        await manager.query(`DELETE FROM "recipients" WHERE "user_id" = $1`, [loser]);
        await manager.query(`UPDATE "relationships" SET "from_id" = $1 WHERE "from_id" = $2 AND "to_id" NOT IN (SELECT "to_id" FROM "relationships" WHERE "from_id" = $1)`, [
            winner,
            loser,
        ]);
        await manager.query(`UPDATE "relationships" SET "to_id" = $1 WHERE "to_id" = $2 AND "from_id" NOT IN (SELECT "from_id" FROM "relationships" WHERE "to_id" = $1)`, [
            winner,
            loser,
        ]);
        await manager.query(`DELETE FROM "relationships" WHERE "from_id" = $1 OR "to_id" = $1`, [loser]);
        await manager.query(`UPDATE "messages" SET "author_id" = $1 WHERE "author_id" = $2`, [winner, loser]);
        await manager.query(`UPDATE "former_recipients" SET "user_id" = $1 WHERE "user_id" = $2 AND "channel_id" NOT IN (SELECT "channel_id" FROM "former_recipients" WHERE "user_id" = $1)`, [winner, loser]);
        await manager.query(`DELETE FROM "former_recipients" WHERE "user_id" = $1`, [loser]);
        await manager.update(database_1.User, { id: loser }, { deleted: true, username: `moved-${loser}`.slice(0, 300), federated_instance: to });
    });
}
async function mergeGuild(winner, loser) {
    const winnerExists = await database_1.Guild.exists({ where: { id: winner } });
    const locals = await database_1.Member.createQueryBuilder("member")
        .innerJoin(database_1.User, "user", "user.id = member.id")
        .select("member.id", "id")
        .where("member.guild_id = :loser", { loser })
        .andWhere("user.federated_instance IS NULL")
        .getRawMany();
    const moved = [];
    if (winnerExists)
        await transaction(async (manager) => {
            for (const { id } of locals) {
                const already = await manager.findOne(database_1.Member, { where: { id: String(id), guild_id: winner }, select: { index: true } });
                if (already)
                    continue;
                await manager.query(`UPDATE "members" SET "guild_id" = $1 WHERE "id" = $2 AND "guild_id" = $3`, [winner, String(id), loser]);
                await manager.query(`DELETE FROM "member_roles" WHERE "index" IN (SELECT "index" FROM "members" WHERE "id" = $1 AND "guild_id" = $2)`, [String(id), winner]);
                moved.push(String(id));
            }
        });
    await (0, federationMirrors_1.deleteMirrorGuild)(loser);
    for (const { id } of locals)
        await (0, util_1.emitEvent)({ event: "GUILD_DELETE", data: { id: loser }, user_id: String(id), origin: "federation" });
    for (const id of moved)
        await (0, federationMirrors_1.emitGuildCreate)(winner, id).catch(() => undefined);
}
async function mergePrivateChannel(winner, loser) {
    const recipients = await database_1.Recipient.find({ where: { channel_id: loser } });
    if (await database_1.Channel.exists({ where: { id: winner } }))
        for (const row of recipients)
            if (!(await database_1.Recipient.exists({ where: { channel_id: winner, user_id: row.user_id } })))
                await database_1.Recipient.create({ channel_id: winner, user_id: row.user_id, closed: row.closed }).save();
    await database_1.Channel.delete({ id: loser });
    for (const row of recipients)
        await (0, util_1.emitEvent)({ event: "CHANNEL_DELETE", data: { id: loser, type: 1 }, user_id: row.user_id, origin: "federation" });
}
async function learnRegistryMoves(document) {
    if (!document?.moves.length)
        return 0;
    let processed = 0;
    for (const move of [...document.moves].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
        if (processed >= MAX_MOVES_PER_REFRESH)
            break;
        const at = new Date(move.at);
        const existing = await database_1.FederationMove.findOne({ where: { from_id: move.from, to_id: move.to, at } });
        const key = `${move.from}>${move.to}@${move.at}`;
        const retry = (existing?.status === "unverified" || existing?.status === "refused") && existing.source === "registry" && Date.now() - (reevaluated.get(key) ?? 0) > REEVALUATE_AFTER;
        if (existing && existing.status !== "pending" && !retry)
            continue;
        reevaluated.set(key, Date.now());
        processed++;
        if (existing?.status === "pending") {
            await runMove(existing);
            continue;
        }
        await evaluate(registryCandidate(move), "registry", document).catch((error) => console.warn(`[Federation] Couldn't process the move of ${move.from}:`, error));
    }
    return processed;
}
const registryCandidate = (move) => ({
    from: move.from,
    to: move.to,
    at: new Date(move.at),
    proof: move.proof,
    registryKey: move.public_key,
    review: move.review,
});
async function resumeMoves() {
    const stuck = await database_1.FederationMove.find({ where: { status: (0, typeorm_1.In)(["pending", "running"]) }, order: { at: "ASC" }, take: MAX_MOVES_PER_REFRESH });
    for (const move of stuck)
        await runMove(move);
    return stuck.length;
}
async function receiveDirectMove(req, sender, raw) {
    const body = (() => {
        try {
            return JSON.parse(raw.toString("utf8"));
        }
        catch {
            throw new util_1.FederationRequestError("bad_request", "The body is not JSON", 400);
        }
    })();
    const statement = (0, util_1.readMoveStatement)(body?.statement);
    if (!statement)
        throw new util_1.FederationRequestError("bad_request", "statement must be a signed move statement", 400);
    if (statement.to !== sender)
        throw new util_1.FederationRequestError("bad_request", "A move statement can only be delivered by the instance it moves to", 400);
    (0, federationNetwork_1.verifySignedWith)(req, raw, statement.public_key);
    if (!(0, federationNetwork_1.takeInbound)(sender))
        throw new util_1.FederationRequestError("rate_limited", "Too many requests from this instance", 429);
    const known = await knownKey(statement.from);
    if (!known)
        return { status: "unknown", detail: `This instance has no record of ${statement.from}.` };
    const response = await (0, util_1.fetchPublicUrl)(`${(0, federationNetwork_1.instanceBaseUrl)(sender)}/.well-known/meowcord`, { headers: { accept: "application/json" }, redirect: "error" }, 0, {
        maxBytes: 256 * 1024,
        timeoutMs: 10_000,
    }).catch((error) => {
        throw new util_1.FederationRequestError("well_known_unusable", `This instance couldn't fetch the well-known document of ${sender}: ${error.message}`, 422);
    });
    const text = response.ok ? Buffer.from(await response.arrayBuffer()).toString("utf8") : "";
    const parsed = (() => {
        try {
            return (0, util_1.parseWellKnown)(JSON.parse(text), sender);
        }
        catch (error) {
            throw new util_1.FederationRequestError("well_known_unusable", `The well-known document of ${sender} is unusable: ${error.message}`, 422);
        }
    })();
    if (parsed.public_key !== statement.public_key)
        throw new util_1.FederationRequestError("key_mismatch", `${sender} serves a different key than the one in the move statement`, 422);
    const existing = await database_1.FederationMove.findOne({ where: { from_id: statement.from, to_id: statement.to, at: new Date(statement.at) } });
    if (existing && existing.status !== "pending")
        return { status: existing.status, detail: existing.detail };
    const move = await evaluate({ from: statement.from, to: statement.to, at: new Date(statement.at), proof: body.statement, registryKey: null, review: "proof" }, "direct", await (0, federation_1.liveDocument)());
    return { status: move.status, detail: move.detail };
}
async function applyMoveManually(id) {
    const move = await database_1.FederationMove.findOne({ where: { id } });
    if (!move)
        return null;
    if (move.status === "applied" || move.status === "running")
        return move;
    const document = await (0, federation_1.liveDocument)();
    const refusal = (0, util_1.moveRefusal)({ from: move.from_id, to: move.to_id }, {
        ownId: (0, federation_1.instanceId)(),
        previousIds: (0, exports.ownPreviousIds)(),
        listedFrom: !!document?.instances.some((instance) => instance.id === move.from_id && instance.state === "active"),
        targetKey: null,
        newKey: null,
    });
    if (refusal) {
        Object.assign(move, { status: "refused", detail: refusal.detail });
        return move.save();
    }
    move.source = "admin";
    move.public_key ??= document?.instances.find((instance) => instance.id === move.to_id)?.public_key ?? (await knownKey(move.to_id));
    return runMove(move);
}
async function listMoves(limit = 100) {
    const rows = await database_1.FederationMove.find({ order: { created_at: "DESC" }, take: limit });
    return rows.map((row) => ({
        id: row.id,
        from: row.from_id,
        to: row.to_id,
        at: row.at,
        source: row.source,
        status: row.status,
        detail: row.detail,
        proof_kind: row.proof_kind,
        key_changed: !!row.previous_key && !!row.public_key && row.previous_key !== row.public_key,
        counts: parseCounts(row.counts),
        created_at: row.created_at,
        applied_at: row.applied_at,
    }));
}
const ownMoveSummary = () => ({
    previous_ids: (0, exports.ownPreviousIds)(),
    statements: ownStatements.map((envelope) => {
        const statement = (0, util_1.readMoveStatement)(envelope);
        return { from: statement?.from ?? envelope.key_id, to: statement?.to ?? null, at: statement?.at ?? null, delivered: lastAnnounce.get(statement?.from ?? "") ?? null };
    }),
});
exports.ownMoveSummary = ownMoveSummary;
async function announceTargets() {
    const own = (0, federation_1.instanceId)();
    const previous = new Set((0, exports.ownPreviousIds)());
    const rows = await database_1.FederatedObject.createQueryBuilder("object").select("DISTINCT object.instance", "instance").limit(ANNOUNCE_TARGETS).getRawMany();
    const deliveries = await database_1.FederationDelivery.find({ select: { instance: true }, take: ANNOUNCE_TARGETS });
    const ids = new Set([...rows.map((row) => String(row.instance)), ...deliveries.map((row) => row.instance), ...(util_1.Config.get().federation.peers ?? [])]);
    return [...ids].filter((id) => (0, util_1.isInstanceId)(id) && id !== own && !previous.has(id)).slice(0, ANNOUNCE_TARGETS);
}
async function announceOwnMoves() {
    if (!util_1.Config.get().federation.enabled)
        return 0;
    const statements = ownStatements.length ? ownStatements : await prepareOwnMoves();
    if (!statements.length)
        return 0;
    const queue = await announceTargets();
    let delivered = 0;
    await Promise.all(Array.from({ length: ANNOUNCE_CONCURRENCY }, async () => {
        for (let target = queue.shift(); target; target = queue.shift()) {
            if (!(await (0, federationNetwork_1.trustFor)(target).catch(() => null)))
                continue;
            for (const statement of statements) {
                const from = (0, util_1.readMoveStatement)(statement)?.from ?? statement.key_id;
                const result = await (0, federationNetwork_1.signedFetch)(target, "POST", "/federation/v2/move", { statement }, 15_000).then((response) => `${target}: ${response.status} ${response.body?.status ?? response.body?.error ?? ""}`.trim(), (error) => `${target}: ${error.message}`);
                lastAnnounce.set(from, { at: new Date().toISOString(), status: result.slice(0, 300) });
                if (/: 2\d\d /.test(`${result} `))
                    delivered++;
            }
        }
    }));
    return delivered;
}
//# sourceMappingURL=federationMoves.js.map