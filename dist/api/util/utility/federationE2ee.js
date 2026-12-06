"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateRemoteE2eeKeys = void 0;
exports.cleanRemoteKeys = cleanRemoteKeys;
exports.remoteE2eeKeys = remoteE2eeKeys;
exports.formerMemberWith = formerMemberWith;
exports.friendInHostChannel = friendInHostChannel;
exports.sharesWithInstance = sharesWithInstance;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const e2ee_1 = require("./e2ee");
const federationIds_1 = require("./federationIds");
const federationNetwork_1 = require("./federationNetwork");
const federationRelay_1 = require("./federationRelay");
const FRESH_FOR = 10 * 60_000;
const SHARED_FOR = 10 * 60_000;
const MAX_DEVICES = 64;
const STATUSES = new Set(["active", "pending", "revoked"]);
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const isKey = (value, length) => typeof value === "string" && !!(0, e2ee_1.decodeKey)(value, length);
const isoTime = (value) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : null);
const signedKey = (value) => isObject(value) && isKey(value.public_key, 32) && isKey(value.signature, 64) ? { public_key: value.public_key, signature: value.signature } : null;
function cleanRemoteKeys(raw, homeUserId) {
    if (!isObject(raw))
        return null;
    const identity_key = isKey(raw.identity_key, 32) ? raw.identity_key : null;
    const devices = (Array.isArray(raw.devices) ? raw.devices : []).slice(0, MAX_DEVICES).flatMap((device) => {
        if (!isObject(device) || !isObject(device.prekey) || typeof device.status !== "string" || !STATUSES.has(device.status))
            return [];
        const { prekey } = device;
        if (!isKey(device.signing_key, 32) || device.device_id !== (0, e2ee_1.e2eeDeviceId)(device.signing_key))
            return [];
        if (!Number.isInteger(prekey.id) || prekey.id < 0 || !isKey(prekey.public_key, 32) || !isKey(prekey.signature, 64))
            return [];
        if (!(0, e2ee_1.verifyEd25519)(device.signing_key, (0, e2ee_1.e2eePrekeyMessage)(device.device_id, prekey.id, prekey.public_key), prekey.signature))
            return [];
        const identity_signature = isKey(device.identity_signature, 64) ? device.identity_signature : null;
        const signed = !!identity_key && !!identity_signature && (0, e2ee_1.verifyEd25519)(identity_key, (0, e2ee_1.e2eeDeviceMessage)(homeUserId, device.device_id, device.signing_key), identity_signature);
        const status = device.status === "active" && !signed ? "pending" : device.status;
        return [
            {
                device_id: device.device_id,
                signing_key: device.signing_key,
                identity_signature,
                status,
                name: typeof device.name === "string" ? device.name.slice(0, 64) : null,
                prekey: { id: prekey.id, public_key: prekey.public_key, signature: prekey.signature },
                created_at: isoTime(device.created_at) ?? new Date(0).toISOString(),
                revoked_at: isoTime(device.revoked_at),
            },
        ];
    });
    return {
        identity_key,
        identity_created_at: isoTime(raw.identity_created_at),
        previous_identity: signedKey(raw.previous_identity),
        backup_key: signedKey(raw.backup_key),
        devices,
    };
}
const parseStored = (row, instance) => {
    if (!row || row.instance !== instance)
        return null;
    try {
        return JSON.parse(row.keys);
    }
    catch {
        return null;
    }
};
const inflight = new Map();
const invalidatedAt = new Map();
async function channelHint(user_id, channel_id) {
    if (channel_id)
        return (0, federationIds_1.canonicalOf)(channel_id);
    const row = (await database_1.Recipient.findOne({ where: { user_id }, select: { channel_id: true } })) ??
        (await database_1.FormerRecipient.findOne({ where: { user_id }, select: { channel_id: true, user_id: true }, order: { left_at: "DESC" } }));
    return row ? (0, federationIds_1.canonicalOf)(row.channel_id) : null;
}
async function fetchRemoteKeys(shadow, channel_id, stored) {
    const started = Date.now();
    const canonical = await (0, federationIds_1.canonicalOf)(shadow.id);
    const home = (0, util_1.parseCanonicalId)(canonical);
    if (!home || home.instance !== shadow.federated_instance)
        return null;
    const channel = await channelHint(shadow.id, channel_id);
    const response = await (0, federationNetwork_1.signedFetch)(home.instance, "GET", `/federation/v2/users/${encodeURIComponent(canonical)}/e2ee${channel ? `?channel=${encodeURIComponent(channel)}` : ""}`, undefined, 10_000).catch((error) => {
        console.warn(`[Federation] Could not fetch the encryption keys of ${canonical}:`, error.message);
        return null;
    });
    if (!response)
        return stored;
    if (response.status === 403 && stored && (await database_1.FormerRecipient.exists({ where: { user_id: shadow.id } }))) {
        await database_1.FederatedE2eeKeys.update({ user_id: shadow.id }, { fetched_at: new Date() });
        return stored;
    }
    if (response.status === 403 || response.status === 404) {
        await database_1.FederatedE2eeKeys.delete({ user_id: shadow.id });
        return null;
    }
    const keys = response.status === 200 ? cleanRemoteKeys(response.body, home.id) : null;
    if (!keys)
        return stored;
    const stale = (invalidatedAt.get(shadow.id) ?? 0) >= started;
    await database_1.FederatedE2eeKeys.save({ user_id: shadow.id, instance: home.instance, keys: JSON.stringify(keys), fetched_at: stale ? new Date(0) : new Date() });
    return keys;
}
async function remoteE2eeKeys(ids, options = {}) {
    const result = new Map();
    const unique = [...new Set(ids)];
    if (!unique.length || !util_1.Config.get().federation.enabled)
        return result;
    const shadows = await database_1.User.find({ where: { id: (0, typeorm_1.In)(unique), federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }, select: { id: true, federated_instance: true } });
    if (!shadows.length)
        return result;
    const rows = new Map((await database_1.FederatedE2eeKeys.find({ where: { user_id: (0, typeorm_1.In)(shadows.map((shadow) => shadow.id)) } })).map((row) => [row.user_id, row]));
    await Promise.all(shadows.map(async (shadow) => {
        const instance = shadow.federated_instance;
        const row = rows.get(shadow.id);
        const stored = parseStored(row, instance);
        if (stored && row && !options.force && Date.now() - row.fetched_at.getTime() < FRESH_FOR) {
            result.set(shadow.id, stored);
            return;
        }
        let pending = inflight.get(shadow.id);
        if (!pending) {
            const fetching = fetchRemoteKeys({ id: shadow.id, federated_instance: instance }, options.channel_id, stored).finally(() => {
                if (inflight.get(shadow.id) === fetching)
                    inflight.delete(shadow.id);
            });
            pending = fetching;
            inflight.set(shadow.id, fetching);
        }
        const keys = await pending;
        if (keys)
            result.set(shadow.id, keys);
    }));
    return result;
}
const invalidateRemoteE2eeKeys = async (user_id) => {
    if (invalidatedAt.size > 20_000)
        invalidatedAt.clear();
    invalidatedAt.set(user_id, Date.now());
    inflight.delete(user_id);
    await database_1.FederatedE2eeKeys.update({ user_id }, { fetched_at: new Date(0) });
};
exports.invalidateRemoteE2eeKeys = invalidateRemoteE2eeKeys;
const shared = new Map();
const sharesConversation = async (user_id, instance) => (await database_1.Recipient.createQueryBuilder("mine")
    .innerJoin(database_1.Recipient, "other", "other.channel_id = mine.channel_id")
    .innerJoin(database_1.User, "user", "user.id = other.user_id")
    .where("mine.user_id = :user_id", { user_id })
    .andWhere("user.federated_instance = :instance", { instance })
    .getCount()) > 0;
const sharesRelationship = async (user_id, instance) => (await database_1.Relationship.createQueryBuilder("relationship")
    .innerJoin(database_1.User, "user", "user.id = relationship.to_id")
    .where("relationship.from_id = :user_id", { user_id })
    .andWhere("relationship.type != :blocked", { blocked: schemas_1.RelationshipType.BLOCKED })
    .andWhere("user.federated_instance = :instance", { instance })
    .getCount()) > 0;
async function confirmedByHost(user_id, instance, channel) {
    const parsed = (0, util_1.parseCanonicalId)(channel);
    if (!parsed || parsed.instance === (0, federationNetwork_1.ownInstance)())
        return false;
    const local = await (0, federationIds_1.localOf)(channel, false);
    const hosted = local ? await database_1.Channel.findOne({ where: { id: local }, select: { id: true, guild_id: true, federated_instance: true } }) : null;
    if (!hosted)
        return false;
    const member = hosted.guild_id
        ? (await database_1.Guild.exists({ where: { id: hosted.guild_id, federated_instance: parsed.instance } })) &&
            (await database_1.Member.exists({ where: { id: user_id, guild_id: hosted.guild_id } }))
        : hosted.federated_instance === parsed.instance && (await database_1.Recipient.exists({ where: { channel_id: hosted.id, user_id } }));
    if (!member)
        return false;
    const user = await database_1.User.findOne({
        where: { id: user_id },
        select: {
            id: true,
            username: true,
            global_name: true,
            avatar: true,
            avatar_decoration_data: true,
            collectibles: true,
            banner: true,
            accent_color: true,
            pronouns: true,
            bio: true,
            public_flags: true,
            avatar_corner_radius: true,
        },
    });
    if (!local || !user)
        return false;
    const response = await (0, federationRelay_1.relayToHost)(parsed.instance, user, "GET", `/channels/${local}`).catch(() => null);
    if (response?.status !== 200 || !isObject(response.body))
        return false;
    if (parsed.instance === instance)
        return true;
    const recipients = (Array.isArray(response.body.recipients) ? response.body.recipients : []).flatMap((recipient) => isObject(recipient) && typeof recipient.id === "string" ? [recipient.id] : []);
    return recipients.length > 0 && (await database_1.User.exists({ where: { id: (0, typeorm_1.In)(recipients), federated_instance: instance } }));
}
async function formerMemberWith(user_id, instance) {
    const former = await database_1.FormerRecipient.find({ where: { user_id }, select: { channel_id: true, user_id: true, host_instance: true } });
    if (!former.length)
        return false;
    if (former.some((row) => row.host_instance === instance))
        return true;
    const members = await database_1.Recipient.find({ where: { channel_id: (0, typeorm_1.In)(former.map((row) => row.channel_id)) }, select: { id: true, user_id: true } });
    return members.length > 0 && database_1.User.exists({ where: { id: (0, typeorm_1.In)(members.map((row) => row.user_id)), federated_instance: instance } });
}
async function friendInHostChannel(user_id, instance, channel) {
    if ((0, util_1.parseCanonicalId)(channel)?.instance !== instance)
        return false;
    const local = await (0, federationIds_1.localOf)(channel, false);
    if (!local)
        return false;
    const recipients = (await database_1.Recipient.find({ where: { channel_id: local }, select: { id: true, user_id: true } })).map((row) => row.user_id);
    if (!recipients.length)
        return false;
    const friends = await database_1.Relationship.find({ where: { from_id: user_id, to_id: (0, typeorm_1.In)(recipients), type: schemas_1.RelationshipType.FRIEND }, select: { id: true, to_id: true } });
    if (!friends.length)
        return false;
    return database_1.User.exists({ where: { id: (0, typeorm_1.In)(friends.map((row) => row.to_id)), federated_instance: (0, typeorm_1.IsNull)() } });
}
async function sharesWithInstance(user_id, instance, channel) {
    const key = `${user_id}:${instance}`;
    if (Date.now() - (shared.get(key) ?? 0) < SHARED_FOR)
        return true;
    const ok = (await sharesConversation(user_id, instance)) ||
        (await sharesRelationship(user_id, instance)) ||
        (await friendInHostChannel(user_id, instance, channel)) ||
        (await formerMemberWith(user_id, instance)) ||
        (await confirmedByHost(user_id, instance, channel));
    if (ok) {
        if (shared.size > 20_000)
            shared.clear();
        shared.set(key, Date.now());
    }
    return ok;
}
//# sourceMappingURL=federationE2ee.js.map