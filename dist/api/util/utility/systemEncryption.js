"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptSystemFiles = exports.encryptSystemPayload = exports.ensureSystemSender = exports.SystemRecipientNotReady = void 0;
exports.sealSystemSpool = sealSystemSpool;
exports.openSystemSpool = openSystemSpool;
const tslib_1 = require("tslib");
const Sql_1 = require("@spacebar/database/Sql");
const node_fs_1 = require("node:fs");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const core_1 = require("@hpke/core");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const e2ee_1 = require("./e2ee");
const suite = new core_1.CipherSuite({
    kem: new core_1.DhkemX25519HkdfSha256(),
    kdf: new core_1.HkdfSha256(),
    aead: new core_1.Aes256Gcm(),
});
const senderFlights = new Map();
const directory = () => process.env.E2EE_SYSTEM_KEY_DIR || node_path_1.default.join(node_path_1.default.dirname(node_path_1.default.resolve(process.env.CONFIG_PATH || "config.json")), ".e2ee-system");
const keyUnavailable = () => new Error("System sender encryption keys are unavailable; restore the instance key files");
class SystemRecipientNotReady extends Error {
    constructor() {
        super("Recipient encryption is not ready yet");
    }
}
exports.SystemRecipientNotReady = SystemRecipientNotReady;
const publicRaw = (key) => String((0, node_crypto_1.createPublicKey)(key).export({ format: "jwk" }).x);
const privateKey = (seed, label, curve) => {
    const secret = Buffer.from((0, node_crypto_1.hkdfSync)("sha256", seed, Buffer.alloc(32), `fosscord-e2ee/v1/system-sender/${label}`, 32));
    try {
        const prefix = Buffer.from(curve === "Ed25519" ? "302e020100300506032b657004220420" : "302e020100300506032b656e04220420", "hex");
        return (0, node_crypto_1.createPrivateKey)({ key: Buffer.concat([prefix, secret]), format: "der", type: "pkcs8" });
    }
    finally {
        secret.fill(0);
    }
};
const signature = (key, message) => (0, node_crypto_1.sign)(null, Buffer.from(message), key).toString("base64url");
const verifyRaw = (publicKey, message, sig) => {
    try {
        const key = (0, node_crypto_1.createPublicKey)({
            key: { kty: "OKP", crv: "Ed25519", x: publicKey },
            format: "jwk",
        });
        return (0, node_crypto_1.verify)(null, Buffer.from(message), key, Buffer.from(sig, "base64url"));
    }
    catch {
        return false;
    }
};
const readSeed = async (filename) => {
    const file = await node_fs_1.promises.open(filename, node_fs_1.constants.O_RDONLY | node_fs_1.constants.O_NOFOLLOW | node_fs_1.constants.O_NONBLOCK);
    try {
        const stat = await file.stat();
        if (!stat.isFile() || (stat.mode & 0o077) !== 0 || stat.size > 128)
            throw keyUnavailable();
        const encoded = (await file.readFile("utf8")).trim();
        const seed = Buffer.from(encoded, "base64url");
        if (seed.length !== 32 || seed.toString("base64url") !== encoded)
            throw keyUnavailable();
        return seed;
    }
    finally {
        await file.close();
    }
};
const loadSeed = async (userId) => {
    const filename = node_path_1.default.join(directory(), `${userId}.key`);
    try {
        const folder = await node_fs_1.promises.lstat(directory());
        if (!folder.isDirectory() || folder.isSymbolicLink() || folder.mode & 0o077)
            throw keyUnavailable();
        return await readSeed(filename);
    }
    catch (error) {
        if (error.code !== "ENOENT")
            throw keyUnavailable();
    }
    if ((await database_1.E2eeIdentity.exists({ where: { user_id: userId } })) || (await database_1.E2eeDevice.exists({ where: { user_id: userId } })))
        throw keyUnavailable();
    await node_fs_1.promises.mkdir(directory(), { recursive: true, mode: 0o700 });
    const stat = await node_fs_1.promises.lstat(directory());
    if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o077) !== 0)
        throw keyUnavailable();
    const temporary = `${filename}.${process.pid}.${(0, node_crypto_1.randomBytes)(12).toString("hex")}.tmp`;
    const seed = (0, node_crypto_1.randomBytes)(32);
    try {
        const file = await node_fs_1.promises.open(temporary, "wx", 0o600);
        try {
            await file.writeFile(`${seed.toString("base64url")}\n`, "utf8");
            await file.sync();
        }
        finally {
            await file.close();
        }
        try {
            await node_fs_1.promises.link(temporary, filename);
        }
        catch (error) {
            if (error.code !== "EEXIST")
                throw error;
        }
        const folder = await node_fs_1.promises.open(directory(), node_fs_1.constants.O_RDONLY);
        try {
            await folder.sync();
        }
        finally {
            await folder.close();
        }
        return await readSeed(filename);
    }
    finally {
        seed.fill(0);
        await node_fs_1.promises.unlink(temporary).catch(() => undefined);
    }
};
const registerSender = async (sender) => {
    if (!/^\d{1,20}$/.test(sender.id) || !["official", "appeals"].includes(sender.username) || !(BigInt(sender.flags ?? 0) & schemas_1.UserFlags.FLAGS.SYSTEM))
        throw keyUnavailable();
    const seed = await loadSeed(sender.id);
    const identity = privateKey(seed, "identity", "Ed25519");
    const signing = privateKey(seed, "device", "Ed25519");
    const prekey = privateKey(seed, "prekey", "X25519");
    seed.fill(0);
    const identityPublic = publicRaw(identity);
    const signingPublic = publicRaw(signing);
    const prekeyPublic = publicRaw(prekey);
    const deviceId = (0, e2ee_1.e2eeDeviceId)(signingPublic);
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw keyUnavailable();
    await database.transaction(async (manager) => {
        await (0, Sql_1.lockTransaction)(manager, `e2ee-system-sender:${sender.id}`);
        const identities = manager.getRepository(database_1.E2eeIdentity);
        const devices = manager.getRepository(database_1.E2eeDevice);
        const known = await identities.findOne({ where: { user_id: sender.id } });
        if (known && known.public_key !== identityPublic)
            throw keyUnavailable();
        if (!known)
            await identities.insert({
                user_id: sender.id,
                public_key: identityPublic,
                previous_key: null,
                rotation_signature: null,
                created_at: new Date(),
            });
        const device = await devices.findOne({ where: { id: deviceId } });
        if (device && (device.user_id !== sender.id || device.status !== "active" || device.signing_key !== signingPublic || device.prekey_public !== prekeyPublic))
            throw keyUnavailable();
        if (!device)
            await devices.insert({
                id: deviceId,
                user_id: sender.id,
                signing_key: signingPublic,
                identity_signature: signature(identity, (0, e2ee_1.e2eeDeviceMessage)(sender.id, deviceId, signingPublic)),
                status: "active",
                name: "Instance system sender",
                prekey_id: 1,
                prekey_public: prekeyPublic,
                prekey_signature: signature(signing, (0, e2ee_1.e2eePrekeyMessage)(deviceId, 1, prekeyPublic)),
                prekey_updated_at: new Date(),
                created_at: new Date(),
                revoked_at: null,
                session_id: null,
            });
    });
    return { deviceId, signing, identityPublic, signingPublic, prekeyPublic };
};
const ensureSystemSender = async (sender) => {
    let flight = senderFlights.get(sender.id);
    if (!flight) {
        flight = registerSender(sender).finally(() => senderFlights.delete(sender.id));
        senderFlights.set(sender.id, flight);
    }
    return flight;
};
exports.ensureSystemSender = ensureSystemSender;
const seal = async (publicKey, key, info, aad) => {
    const recipientPublicKey = await suite.kem.deserializePublicKey(Buffer.from(publicKey, "base64url"));
    const { ct, enc } = await suite.seal({ recipientPublicKey, info: Buffer.from(info) }, key, Buffer.from(aad));
    return {
        enc: Buffer.from(enc).toString("base64url"),
        wrapped: Buffer.from(ct).toString("base64url"),
    };
};
const encryptSystemPayload = async (sender, members, channelId, nonce, payload) => {
    const managed = await (0, exports.ensureSystemSender)(sender);
    const ids = [...new Set([sender.id, ...members])];
    const directory = await (0, e2ee_1.e2eeUserKeys)(ids);
    const targets = [];
    const backups = [];
    for (const id of ids) {
        const keys = directory[id];
        const active = keys?.devices.filter((device) => device.status === "active") ?? [];
        if (!keys?.identity_key || !active.length)
            throw new SystemRecipientNotReady();
        for (const device of active) {
            if (device.device_id !== (0, e2ee_1.e2eeDeviceId)(device.signing_key) ||
                !device.identity_signature ||
                !verifyRaw(keys.identity_key, (0, e2ee_1.e2eeDeviceMessage)(id, device.device_id, device.signing_key), device.identity_signature) ||
                !verifyRaw(device.signing_key, (0, e2ee_1.e2eePrekeyMessage)(device.device_id, device.prekey.id, device.prekey.public_key), device.prekey.signature))
                throw new Error("Recipient encryption keys could not be verified");
            targets.push({
                userId: id,
                deviceId: device.device_id,
                prekeyId: device.prekey.id,
                publicKey: device.prekey.public_key,
            });
        }
        if (keys.backup_key && verifyRaw(keys.identity_key, (0, e2ee_1.e2eeBackupKeyMessage)(id, keys.backup_key.public_key), keys.backup_key.signature))
            backups.push({ userId: id, publicKey: keys.backup_key.public_key });
    }
    if (targets.length > (0, e2ee_1.e2eeLimits)().maxEnvelopeDevices)
        throw new Error("Too many active recipient encryption devices");
    const bind = `n:${nonce}`;
    const aad = `fosscord-e2ee/v1/msg\n${channelId}\n${sender.id}\n${managed.deviceId}\n${bind}`;
    const key = (0, node_crypto_1.randomBytes)(32);
    try {
        const iv = (0, node_crypto_1.randomBytes)(12);
        const cipher = (0, node_crypto_1.createCipheriv)("aes-256-gcm", key, iv);
        cipher.setAAD(Buffer.from(aad));
        const ct = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final(), cipher.getAuthTag()]).toString("base64url");
        const keys = await Promise.all(targets.map(async (target) => ({
            user_id: target.userId,
            device_id: target.deviceId,
            prekey_id: target.prekeyId,
            ...(await seal(target.publicKey, key, "fosscord-e2ee/v1/wrap", `${aad}\n${target.deviceId}`)),
        })));
        const backup = await Promise.all(backups.map(async (target) => ({
            user_id: target.userId,
            ...(await seal(target.publicKey, key, "fosscord-e2ee/v1/backup-wrap", `${aad}\nbackup:${target.userId}`)),
        })));
        const unsigned = {
            v: 1,
            alg: "x25519-hpke-aes256gcm-ed25519",
            sender_device: managed.deviceId,
            iv: iv.toString("base64url"),
            ct,
            keys,
            ...(backup.length ? { backup } : {}),
        };
        const signed = [
            "fosscord-e2ee/v1/sig",
            channelId,
            sender.id,
            bind,
            unsigned.v,
            unsigned.alg,
            unsigned.sender_device,
            null,
            unsigned.iv,
            unsigned.ct,
            [...keys].sort((a, b) => (a.device_id < b.device_id ? -1 : 1)).map((entry) => [entry.user_id, entry.device_id, entry.prekey_id, entry.enc, entry.wrapped]),
        ];
        if (unsigned.backup)
            signed.push([...unsigned.backup].sort((a, b) => (a.user_id < b.user_id ? -1 : 1)).map((entry) => [entry.user_id, entry.enc, entry.wrapped]));
        return { ...unsigned, sig: signature(managed.signing, JSON.stringify(signed)) };
    }
    finally {
        key.fill(0);
    }
};
exports.encryptSystemPayload = encryptSystemPayload;
const encryptSystemFiles = (files) => files.map((file, index) => {
    const key = (0, node_crypto_1.randomBytes)(32);
    const iv = (0, node_crypto_1.randomBytes)(12);
    const filename = `${(0, node_crypto_1.randomBytes)(16).toString("hex")}.bin`;
    const parts = [];
    const count = Math.max(1, Math.ceil(file.buffer.length / 65536));
    for (let chunk = 0; chunk < count; chunk++) {
        const nonce = Buffer.from(iv);
        nonce.writeUInt32BE((nonce.readUInt32BE(8) ^ chunk) >>> 0, 8);
        const cipher = (0, node_crypto_1.createCipheriv)("aes-256-gcm", key, nonce);
        cipher.setAAD(Buffer.from(`fosscord-e2ee/v1/file\n${chunk}\n${chunk === count - 1 ? 1 : 0}`));
        parts.push(Buffer.concat([cipher.update(file.buffer.subarray(chunk * 65536, (chunk + 1) * 65536)), cipher.final(), cipher.getAuthTag()]));
    }
    const meta = {
        name: filename,
        filename: file.originalname.slice(0, 200),
        content_type: file.mimetype,
        size: file.buffer.length,
        key: key.toString("base64url"),
        iv: iv.toString("base64url"),
    };
    key.fill(0);
    return {
        fieldname: `files[${index}]`,
        originalname: filename,
        mimetype: "application/octet-stream",
        buffer: Buffer.concat(parts),
        meta,
    };
});
exports.encryptSystemFiles = encryptSystemFiles;
async function sealSystemSpool(sender, announcementId, value) {
    await (0, exports.ensureSystemSender)(sender);
    const seed = await loadSeed(sender.id);
    const key = Buffer.from((0, node_crypto_1.hkdfSync)("sha256", seed, Buffer.alloc(32), "fosscord-e2ee/v1/announcement-spool", 32));
    seed.fill(0);
    try {
        const iv = (0, node_crypto_1.randomBytes)(12);
        const cipher = (0, node_crypto_1.createCipheriv)("aes-256-gcm", key, iv);
        cipher.setAAD(Buffer.from(announcementId));
        return Buffer.concat([iv, cipher.update(value, "utf8"), cipher.final(), cipher.getAuthTag()]);
    }
    finally {
        key.fill(0);
    }
}
async function openSystemSpool(sender, announcementId, value) {
    const seed = await loadSeed(sender.id);
    const key = Buffer.from((0, node_crypto_1.hkdfSync)("sha256", seed, Buffer.alloc(32), "fosscord-e2ee/v1/announcement-spool", 32));
    seed.fill(0);
    try {
        const cipher = (0, node_crypto_1.createDecipheriv)("aes-256-gcm", key, value.subarray(0, 12));
        cipher.setAAD(Buffer.from(announcementId));
        cipher.setAuthTag(value.subarray(-16));
        return Buffer.concat([cipher.update(value.subarray(12, -16)), cipher.final()]).toString("utf8");
    }
    finally {
        key.fill(0);
    }
}
//# sourceMappingURL=systemEncryption.js.map