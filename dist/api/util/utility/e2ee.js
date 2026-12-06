"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isE2eeChannelType = exports.verifyEd25519 = exports.e2eeBackupKeyMessage = exports.e2eeRotationMessage = exports.e2eePrekeyMessage = exports.e2eeDeviceMessage = exports.e2eeDeviceId = exports.decodeKey = exports.e2eeRateLimit = exports.E2eeErrors = exports.e2eeLimits = exports.E2EE_MAX_MENTIONS = exports.E2EE_ALGORITHM = exports.E2EE_FALLBACK_CONTENT = void 0;
exports.localE2eeUserKeys = localE2eeUserKeys;
exports.e2eeUserKeys = e2eeUserKeys;
exports.e2eeDevicesOf = e2eeDevicesOf;
exports.revokeE2eeDevices = revokeE2eeDevices;
exports.endE2eeDeviceSession = endE2eeDeviceSession;
exports.pruneE2eeDevices = pruneE2eeDevices;
exports.withE2eeSessions = withE2eeSessions;
exports.e2eeChannelIdsFor = e2eeChannelIdsFor;
exports.emitE2eeUserEvent = emitE2eeUserEvent;
exports.revokeStaleE2eeDevices = revokeStaleE2eeDevices;
exports.sharesE2eeContext = sharesE2eeContext;
exports.applyE2eeToMessage = applyE2eeToMessage;
exports.withE2eeMutation = withE2eeMutation;
const tslib_1 = require("tslib");
const node_crypto_1 = require("node:crypto");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const RateLimit_1 = tslib_1.__importDefault(require("../../middlewares/RateLimit"));
const federationE2ee_1 = require("./federationE2ee");
const federationIds_1 = require("./federationIds");
exports.E2EE_FALLBACK_CONTENT = "🔒 Encrypted message";
exports.E2EE_ALGORITHM = "x25519-hpke-aes256gcm-ed25519";
exports.E2EE_MAX_MENTIONS = 100;
const e2eeLimits = () => util_1.Config.get().limits.e2ee;
exports.e2eeLimits = e2eeLimits;
exports.E2eeErrors = {
    DEVICE_MISMATCH: new util_1.ApiError("E2EE_DEVICE_MISMATCH", 90001, 409),
    REQUIRED: new util_1.ApiError("E2EE_REQUIRED", 90002, 400),
    INVALID_ENVELOPE: new util_1.ApiError("E2EE_INVALID_ENVELOPE", 90003, 400),
    UNSUPPORTED: new util_1.ApiError("E2EE_UNSUPPORTED", 90004, 400),
    NOT_ENABLED: new util_1.ApiError("E2EE_NOT_ENABLED", 90005, 400),
    UNKNOWN_DEVICE: new util_1.ApiError("E2EE_UNKNOWN_DEVICE", 90006, 403),
    RECIPIENT_NO_DEVICES: new util_1.ApiError("E2EE_RECIPIENT_NO_DEVICES", 90007, 400),
    IDENTITY_EXISTS: new util_1.ApiError("E2EE_IDENTITY_EXISTS", 90008, 409),
    INVALID_SIGNATURE: new util_1.ApiError("E2EE_INVALID_SIGNATURE", 90009, 400),
    NO_IDENTITY: new util_1.ApiError("E2EE_NO_IDENTITY", 90010, 400),
    CANNOT_DISABLE: new util_1.ApiError("E2EE_CANNOT_DISABLE", 90011, 400),
    BACKUP_CONFLICT: new util_1.ApiError("E2EE_BACKUP_CONFLICT", 90012, 409),
    NO_BACKUP: new util_1.ApiError("E2EE_NO_BACKUP", 90013, 404),
    INVALID_BACKUP: new util_1.ApiError("E2EE_INVALID_BACKUP", 90014, 400),
    INVALID_LINK: new util_1.ApiError("E2EE_INVALID_LINK", 90015, 400),
    PLAINTEXT_ATTACHMENT: new util_1.ApiError("E2EE_PLAINTEXT_ATTACHMENT", 90016, 400),
};
const e2eeRateLimit = (bucket, count, window) => {
    const fixed = typeof count === "number" ? (0, RateLimit_1.default)({ bucket, count, window }) : null;
    return (req, res, next) => {
        if (!util_1.Config.get().limits.rate.enabled)
            return next();
        return (fixed ?? (0, RateLimit_1.default)({ bucket, count: count(), window }))(req, res, next);
    };
};
exports.e2eeRateLimit = e2eeRateLimit;
const b64url = /^[A-Za-z0-9_-]+$/;
const decodeKey = (value, length) => {
    if (typeof value !== "string" || !b64url.test(value))
        return null;
    const bytes = Buffer.from(value, "base64url");
    return bytes.length === length ? bytes : null;
};
exports.decodeKey = decodeKey;
const e2eeDeviceId = (signingKey) => (0, node_crypto_1.createHash)("sha256").update(Buffer.from(signingKey, "base64url")).digest().subarray(0, 16).toString("base64url");
exports.e2eeDeviceId = e2eeDeviceId;
const e2eeDeviceMessage = (userId, deviceId, signingKey) => `fosscord-e2ee/v1/device\n${userId}\n${deviceId}\n${signingKey}`;
exports.e2eeDeviceMessage = e2eeDeviceMessage;
const e2eePrekeyMessage = (deviceId, prekeyId, publicKey) => `fosscord-e2ee/v1/prekey\n${deviceId}\n${prekeyId}\n${publicKey}`;
exports.e2eePrekeyMessage = e2eePrekeyMessage;
const e2eeRotationMessage = (userId, previousKey, nextKey) => `fosscord-e2ee/v1/identity-rotate\n${userId}\n${previousKey}\n${nextKey}`;
exports.e2eeRotationMessage = e2eeRotationMessage;
const e2eeBackupKeyMessage = (userId, publicKey) => `fosscord-e2ee/v1/backup-key\n${userId}\n${publicKey}`;
exports.e2eeBackupKeyMessage = e2eeBackupKeyMessage;
async function localE2eeUserKeys(ids) {
    const users = {};
    if (!ids.length)
        return users;
    const [identities, backups, devices] = await Promise.all([
        database_1.E2eeIdentity.find({ where: { user_id: (0, typeorm_1.In)(ids) } }),
        database_1.E2eeKeyBackup.find({
            where: { user_id: (0, typeorm_1.In)(ids) },
            select: {
                user_id: true,
                identity_key: true,
                backup_public_key: true,
                backup_key_signature: true,
            },
        }),
        database_1.E2eeDevice.find({ where: { user_id: (0, typeorm_1.In)(ids) }, order: { created_at: "ASC" } }),
    ]);
    for (const id of ids) {
        const identity = identities.find((i) => i.user_id === id);
        const backup = backups.find((b) => b.user_id === id && b.identity_key === identity?.public_key);
        users[id] = {
            identity_key: identity?.public_key ?? null,
            identity_created_at: identity?.created_at.toISOString() ?? null,
            previous_identity: identity?.previous_key && identity.rotation_signature ? { public_key: identity.previous_key, signature: identity.rotation_signature } : null,
            backup_key: backup ? { public_key: backup.backup_public_key, signature: backup.backup_key_signature } : null,
            devices: devices.filter((d) => d.user_id === id).map((d) => d.toPublic()),
        };
    }
    return users;
}
async function e2eeUserKeys(ids, options = {}) {
    const users = await localE2eeUserKeys(ids);
    const remote = await (0, federationE2ee_1.remoteE2eeKeys)(ids, options).catch((error) => {
        console.warn("[E2EE] Could not load the keys of users from other instances:", error.message);
        return new Map();
    });
    for (const [id, keys] of remote)
        users[id] = keys;
    return users;
}
async function e2eeDevicesOf(userIds, options = {}) {
    if (!userIds.length)
        return [];
    const [local, remote] = await Promise.all([
        database_1.E2eeDevice.find({ where: { user_id: (0, typeorm_1.In)(userIds) } }),
        (0, federationE2ee_1.remoteE2eeKeys)(userIds, options).catch((error) => {
            console.warn("[E2EE] Could not load the devices of users from other instances:", error.message);
            return new Map();
        }),
    ]);
    return [
        ...local.map((device) => ({
            id: device.id,
            user_id: device.user_id,
            status: device.status,
            prekey_id: device.prekey_id,
            signing_key: device.signing_key,
            revoked_at: device.revoked_at,
        })),
        ...[...remote].flatMap(([user_id, keys]) => keys.devices.map((device) => ({
            id: device.device_id,
            user_id,
            status: device.status,
            prekey_id: device.prekey.id,
            signing_key: device.signing_key,
            revoked_at: device.revoked_at ? new Date(device.revoked_at) : null,
        }))),
    ];
}
async function revokeE2eeDevices(devices) {
    if (!devices.length)
        return;
    const now = new Date();
    for (const device of devices) {
        device.status = "revoked";
        device.revoked_at = now;
    }
    const users = [...new Set(devices.map((device) => device.user_id))].sort();
    for (const userId of users) {
        await withE2eeMutation(userId, async (manager) => {
            await manager.update(database_1.E2eeDevice, { user_id: userId, id: (0, typeorm_1.In)(devices.filter((device) => device.user_id === userId).map((device) => device.id)) }, {
                status: "revoked",
                revoked_at: now,
            });
        });
    }
}
async function endE2eeDeviceSession(device, keep, origin) {
    if (!device.session_id || device.session_id === keep)
        return;
    const session = await database_1.Session.findOne({
        where: { session_id: device.session_id, user_id: device.user_id },
    });
    if (!session)
        return;
    await (0, util_1.emitEvent)({ session_id: session.session_id, event: "SB_SESSION_REMOVE", origin });
    await session.remove();
}
async function pruneE2eeDevices(userId) {
    const pending = await database_1.E2eeDevice.find({ where: { user_id: userId, status: "pending" } });
    if (!pending.length)
        return false;
    const sessions = await database_1.Session.find({ where: { user_id: userId }, select: { session_id: true } });
    const live = new Set(sessions.map((s) => s.session_id));
    const cutoff = Date.now() - (0, exports.e2eeLimits)().pendingDeviceTtlHours * 3600 * 1000;
    const stale = pending.filter((d) => (d.session_id && !live.has(d.session_id)) || d.created_at.getTime() < cutoff);
    await revokeE2eeDevices(stale);
    return stale.length > 0;
}
async function withE2eeSessions(userId, devices) {
    const rows = await database_1.E2eeDevice.find({
        where: { user_id: userId, status: (0, typeorm_1.Not)("revoked") },
        select: { id: true, session_id: true },
    });
    const ids = rows.map((r) => r.session_id).filter((id) => !!id);
    const sessions = ids.length ? await database_1.Session.find({ where: { user_id: userId, session_id: (0, typeorm_1.In)(ids) } }) : [];
    return devices.map((device) => {
        const sessionId = rows.find((r) => r.id === device.device_id)?.session_id;
        if (!sessionId)
            return { ...device, session: null };
        const session = sessions.find((s) => s.session_id === sessionId);
        return {
            ...device,
            session: {
                signed_in: !!session,
                last_seen: (session?.last_seen ?? session?.created_at)?.toISOString() ?? null,
                os: session?.client_info?.os ?? null,
                browser: session?.client_info?.browser ?? null,
                location: session?.last_seen_location ?? null,
            },
        };
    });
}
const verifyEd25519 = (publicKey, message, signature) => {
    if (!(0, exports.decodeKey)(publicKey, 32) || !(0, exports.decodeKey)(signature, 64))
        return false;
    try {
        const key = (0, node_crypto_1.createPublicKey)({
            key: { kty: "OKP", crv: "Ed25519", x: publicKey },
            format: "jwk",
        });
        return (0, node_crypto_1.verify)(null, Buffer.from(message), key, Buffer.from(signature, "base64url"));
    }
    catch {
        return false;
    }
};
exports.verifyEd25519 = verifyEd25519;
const isE2eeChannelType = (type) => type === schemas_1.ChannelType.DM || type === schemas_1.ChannelType.GROUP_DM;
exports.isE2eeChannelType = isE2eeChannelType;
async function e2eeChannelIdsFor(userId) {
    const recipients = await database_1.Recipient.find({
        where: { user_id: userId },
        select: { channel_id: true },
    });
    if (!recipients.length)
        return [];
    const channels = await database_1.Channel.find({
        where: [
            {
                id: (0, typeorm_1.In)(recipients.map((r) => r.channel_id)),
                type: (0, typeorm_1.In)([schemas_1.ChannelType.DM, schemas_1.ChannelType.GROUP_DM]),
            },
            { id: (0, typeorm_1.In)(recipients.map((r) => r.channel_id)), e2ee_enabled_at: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
        ],
        select: { id: true },
    });
    return channels.map((c) => c.id);
}
async function emitE2eeUserEvent(event, userId) {
    const mine = await database_1.Recipient.find({ where: { user_id: userId }, select: { channel_id: true } });
    const peers = mine.length
        ? await database_1.Recipient.find({
            where: { channel_id: (0, typeorm_1.In)(mine.map((r) => r.channel_id)) },
            select: { user_id: true },
        })
        : [];
    const data = { user_id: userId };
    await Promise.all([...new Set([userId, ...peers.map((r) => r.user_id)])].map((id) => (0, util_1.emitEvent)({ event, user_id: id, data })));
}
async function revokeStaleE2eeDevices(userId) {
    const [sessions, devices] = await Promise.all([
        database_1.Session.find({ where: { user_id: userId }, select: { session_id: true } }),
        database_1.E2eeDevice.find({
            where: { user_id: userId, status: (0, typeorm_1.Not)("revoked") },
            select: { id: true, session_id: true },
        }),
    ]);
    const live = new Set(sessions.map((s) => s.session_id));
    const stale = devices.filter((d) => !d.session_id || !live.has(d.session_id)).map((d) => d.id);
    if (!stale.length)
        return;
    await database_1.E2eeDevice.update({ id: (0, typeorm_1.In)(stale) }, { status: "revoked", revoked_at: new Date() });
    await emitE2eeUserEvent("E2EE_DEVICES_UPDATE", userId);
}
async function sharesE2eeContext(userId, others) {
    const targets = others.filter((id) => id !== userId);
    if (!targets.length)
        return new Set([userId]);
    const allowed = new Set([userId]);
    const relationships = await database_1.Relationship.find({
        where: { from_id: userId, to_id: (0, typeorm_1.In)(targets), type: schemas_1.RelationshipType.FRIEND },
        select: { to_id: true },
    });
    relationships.forEach((r) => allowed.add(r.to_id));
    const mine = await database_1.Recipient.find({ where: { user_id: userId }, select: { channel_id: true } });
    if (mine.length) {
        const where = { channel_id: (0, typeorm_1.In)(mine.map((r) => r.channel_id)), user_id: (0, typeorm_1.In)(targets) };
        const [current, former] = await Promise.all([
            database_1.Recipient.find({ where, select: { user_id: true } }),
            database_1.FormerRecipient.find({ where, select: { channel_id: true, user_id: true } }),
        ]);
        [...current, ...former].forEach((r) => allowed.add(r.user_id));
    }
    return allowed;
}
const isEnvelope = (value) => {
    if (!value || typeof value !== "object")
        return false;
    const env = value;
    if ((env.v !== 1 && env.v !== 2) || env.alg !== exports.E2EE_ALGORITHM)
        return false;
    const userId = (id) => typeof id === "string" && (env.v === 1 || util_1.CANONICAL.test(id));
    if (typeof env.sender_device !== "string" || !Array.isArray(env.keys) || !env.keys.length || env.keys.length > (0, exports.e2eeLimits)().maxEnvelopeDevices)
        return false;
    if (!(0, exports.decodeKey)(env.iv, 12) || typeof env.ct !== "string" || !b64url.test(env.ct) || !(0, exports.decodeKey)(env.sig, 64))
        return false;
    if (env.mid !== undefined && (typeof env.mid !== "string" || !(env.v === 1 ? /^\d+$/ : util_1.CANONICAL).test(env.mid)))
        return false;
    if (env.backup !== undefined) {
        if (!Array.isArray(env.backup) || env.backup.length > (0, exports.e2eeLimits)().maxEnvelopeDevices)
            return false;
        const users = new Set();
        const valid = env.backup.every((entry) => {
            if (!entry || !userId(entry.user_id) || users.has(entry.user_id))
                return false;
            users.add(entry.user_id);
            return !!(0, exports.decodeKey)(entry.enc, 32) && typeof entry.wrapped === "string" && b64url.test(entry.wrapped);
        });
        if (!valid)
            return false;
    }
    if (env.mentions !== undefined) {
        if (!Array.isArray(env.mentions) || !env.mentions.length || env.mentions.length > exports.E2EE_MAX_MENTIONS)
            return false;
        if (!env.mentions.every(userId) || new Set(env.mentions).size !== env.mentions.length)
            return false;
    }
    const seen = new Set();
    return env.keys.every((key) => {
        if (seen.has(key.device_id))
            return false;
        seen.add(key.device_id);
        return (userId(key.user_id) &&
            typeof key.device_id === "string" &&
            Number.isInteger(key.prekey_id) &&
            !!(0, exports.decodeKey)(key.enc, 32) &&
            typeof key.wrapped === "string" &&
            b64url.test(key.wrapped));
    });
};
const OPAQUE_FILENAME = /^[a-z0-9]{8,64}\.bin$/;
const PLAINTEXT_ATTACHMENT_FIELDS = [
    "title",
    "description",
    "duration_secs",
    "waveform",
    "is_clip",
    "is_remix",
    "is_thumbnail",
    "is_spoiler",
    "clip_created_at",
    "clip_participant_ids",
];
const opaqueAttachments = (opts, message) => (message.attachments ?? []).every((attachment) => OPAQUE_FILENAME.test(attachment.filename) &&
    !attachment.width &&
    !attachment.height &&
    (!attachment.content_type || attachment.content_type === "application/octet-stream") &&
    !attachment.description &&
    !attachment.waveform) &&
    (opts.attachments ?? []).every((reference) => reference instanceof database_1.Attachment || PLAINTEXT_ATTACHMENT_FIELDS.every((field) => !reference[field]));
async function applyE2eeToMessage(opts, channel, message) {
    await database_1.Channel.ensureDefaultPrivateEncryption(channel, opts.author_id);
    const envelope = opts.encrypted ?? null;
    const encryptedChannel = channel.e2ee_enabled_at != null;
    const userMessage = !!opts.author_id && !opts.webhook_id && !opts.application_id && [schemas_1.MessageType.DEFAULT, schemas_1.MessageType.REPLY].includes(opts.type ?? schemas_1.MessageType.DEFAULT);
    if (!envelope) {
        if (encryptedChannel && [schemas_1.MessageType.DEFAULT, schemas_1.MessageType.REPLY].includes(opts.type ?? schemas_1.MessageType.DEFAULT))
            throw exports.E2eeErrors.REQUIRED;
        message.encrypted = null;
        return;
    }
    if (!encryptedChannel)
        throw exports.E2eeErrors.NOT_ENABLED;
    if (!userMessage)
        throw exports.E2eeErrors.UNSUPPORTED;
    if (Buffer.byteLength(JSON.stringify(envelope)) > (0, exports.e2eeLimits)().maxEnvelopeBytes || !isEnvelope(envelope))
        throw exports.E2eeErrors.INVALID_ENVELOPE;
    const content = opts.content?.trim();
    if (content && content !== exports.E2EE_FALLBACK_CONTENT)
        throw exports.E2eeErrors.REQUIRED;
    if (opts.sticker_ids?.length || opts.poll || opts.components?.length || opts.tts || opts.message_reference?.type === 1)
        throw exports.E2eeErrors.UNSUPPORTED;
    if (!opaqueAttachments(opts, message))
        throw exports.E2eeErrors.PLAINTEXT_ATTACHMENT;
    const memberIds = channel.recipients?.map((r) => r.user_id) ?? [];
    const federated = !!channel.federated_instance || (memberIds.length > 0 && (await database_1.User.exists({ where: { id: (0, typeorm_1.In)(memberIds), federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) } })));
    if (envelope.v !== (federated ? 2 : 1))
        throw exports.E2eeErrors.INVALID_ENVELOPE;
    const editing = !!opts.edited_timestamp;
    if (envelope.mid !== undefined && (!editing || !opts.id || envelope.mid !== (envelope.v === 2 ? await (0, federationIds_1.canonicalOf)(opts.id) : opts.id)))
        throw exports.E2eeErrors.INVALID_ENVELOPE;
    const canonical = envelope.v === 2
        ? await (0, federationIds_1.localIds)([...envelope.keys.map((k) => k.user_id), ...(envelope.backup ?? []).map((b) => b.user_id), ...(envelope.mentions ?? [])], { create: false })
        : null;
    const localUser = (id) => (canonical ? (canonical.get(id) ?? null) : id);
    const mentioned = (envelope.mentions ?? []).map(localUser);
    if (mentioned.some((id) => !id || id === opts.author_id || !memberIds.includes(id)))
        throw exports.E2eeErrors.INVALID_ENVELOPE;
    if (!editing || envelope.mid !== undefined) {
        if (envelope.backup?.some((b) => !memberIds.includes(localUser(b.user_id) ?? "")))
            throw exports.E2eeErrors.INVALID_ENVELOPE;
        const check = async (force) => {
            const devices = await e2eeDevicesOf([...new Set([opts.author_id, ...memberIds])], { force, channel_id: channel.id });
            if (!devices.some((d) => d.id === envelope.sender_device && d.user_id === opts.author_id && d.status === "active"))
                return exports.E2eeErrors.UNKNOWN_DEVICE;
            const active = devices.filter((d) => d.status === "active" && memberIds.includes(d.user_id));
            const required = new Map(active.map((d) => [d.id, d]));
            const given = new Set(envelope.keys.map((k) => k.device_id));
            const missing = active.some((d) => !given.has(d.id));
            const unknown = envelope.keys.some((k) => {
                const device = required.get(k.device_id);
                return !device || device.user_id !== localUser(k.user_id) || device.prekey_id !== k.prekey_id;
            });
            return missing || unknown ? exports.E2eeErrors.DEVICE_MISMATCH : null;
        };
        let failure = await check(false);
        if (failure && federated)
            failure = await check(true);
        if (failure)
            throw failure;
    }
    const allowed = opts.allowed_mentions;
    const pinged = mentioned.filter((id) => !allowed || allowed.parse?.includes("users") || allowed.users?.includes(id));
    if (pinged.length)
        message.mentions = await database_1.User.find({ where: { id: (0, typeorm_1.In)(pinged) } });
    opts.content = exports.E2EE_FALLBACK_CONTENT;
    opts.embeds = [];
    message.encrypted = envelope;
    message.content = exports.E2EE_FALLBACK_CONTENT;
    message.embeds = [];
    message.flags = Number(BigInt(message.flags ?? 0) | util_1.MessageFlags.FLAGS.SUPPRESS_EMBEDS);
}
async function withE2eeMutation(userId, operation) {
    return database_1.User.getRepository().manager.transaction(async (manager) => {
        const user = await manager.findOneOrFail(database_1.User, {
            where: { id: userId },
            select: { id: true, data: true },
            lock: { mode: "pessimistic_write" },
        });
        return operation(manager, user);
    });
}
//# sourceMappingURL=e2ee.js.map