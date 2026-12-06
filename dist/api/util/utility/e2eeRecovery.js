"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sealRecoverySecret = sealRecoverySecret;
exports.openRecoverySecret = openRecoverySecret;
exports.validateBackupSecret = validateBackupSecret;
exports.recoveryProof = recoveryProof;
const tslib_1 = require("tslib");
const node_fs_1 = require("node:fs");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const database_1 = require("@spacebar/database");
const HTTPError_1 = require("lambert-server/HTTPError");
const unavailable = () => new HTTPError_1.HTTPError("Account recovery is temporarily unavailable", 503);
const invalid = () => new HTTPError_1.HTTPError("Invalid account recovery data", 400);
const decode = (value, length) => {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value) || value.length > 32_768)
        throw invalid();
    const decoded = Buffer.from(value, "base64url");
    if (decoded.toString("base64url") !== value || (length !== undefined && decoded.length !== length))
        throw invalid();
    return decoded;
};
const keyMaterial = (value) => {
    const key = value.trim();
    return /^[0-9a-fA-F]{64}$/.test(key) ? Buffer.from(key, "hex") : decode(key, 32);
};
const keyFile = () => process.env.E2EE_RECOVERY_KEY_FILE || node_path_1.default.join(node_path_1.default.dirname(node_path_1.default.resolve(process.env.CONFIG_PATH || "config.json")), ".e2ee-recovery.key");
const readMasterFile = async (filename) => {
    const file = await promises_1.default.open(filename, node_fs_1.constants.O_RDONLY | node_fs_1.constants.O_NOFOLLOW);
    try {
        const stat = await file.stat();
        if (!stat.isFile() || (stat.mode & 0o077) !== 0 || stat.size > 128)
            throw unavailable();
        return keyMaterial((await file.readFile("utf8")).trim());
    }
    finally {
        await file.close();
    }
};
const loadMaster = async () => {
    if (process.env.E2EE_RECOVERY_MASTER_KEY?.trim())
        return keyMaterial(process.env.E2EE_RECOVERY_MASTER_KEY);
    const filename = keyFile();
    try {
        return await readMasterFile(filename);
    }
    catch (error) {
        if (error.code !== "ENOENT")
            throw unavailable();
    }
    if ((await database_1.E2eeRecovery.count()) > 0)
        throw unavailable();
    const temporary = `${filename}.${process.pid}.${(0, node_crypto_1.randomBytes)(12).toString("hex")}.tmp`;
    let file;
    try {
        file = await promises_1.default.open(temporary, "wx", 0o600);
        await file.writeFile(`${(0, node_crypto_1.randomBytes)(32).toString("base64url")}\n`, "utf8");
        await file.sync();
        await file.close();
        file = undefined;
        try {
            await promises_1.default.link(temporary, filename);
        }
        catch (error) {
            if (error.code !== "EEXIST")
                throw error;
        }
        const directory = await promises_1.default.open(node_path_1.default.dirname(filename), node_fs_1.constants.O_RDONLY);
        try {
            await directory.sync();
        }
        finally {
            await directory.close();
        }
        return await readMasterFile(filename);
    }
    finally {
        if (file)
            await file.close().catch(() => undefined);
        await promises_1.default.unlink(temporary).catch(() => undefined);
    }
};
let master;
const recoveryMaster = () => {
    if (!master) {
        master = loadMaster().catch(() => {
            master = undefined;
            throw unavailable();
        });
    }
    return master;
};
const account = (userId, identityKey) => {
    if (typeof userId !== "string" || !/^[0-9]{1,20}$/.test(userId))
        throw invalid();
    decode(identityKey, 32);
};
const aad = (userId, identityKey, backupPublicKey) => {
    account(userId, identityKey);
    decode(backupPublicKey, 32);
    return Buffer.from(`fosscord-e2ee/v1/server-recovery-secret\n${userId}\n${identityKey}\n${backupPublicKey}`, "utf8");
};
const encrypt = (key, plaintext, binding) => {
    const iv = (0, node_crypto_1.randomBytes)(12);
    const cipher = (0, node_crypto_1.createCipheriv)("aes-256-gcm", key, iv);
    cipher.setAAD(binding);
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return Buffer.concat([iv, ciphertext, cipher.getAuthTag()]).toString("base64url");
};
const decrypt = (key, box, binding) => {
    const bytes = decode(box);
    if (bytes.length < 28)
        throw invalid();
    const decipher = (0, node_crypto_1.createDecipheriv)("aes-256-gcm", key, bytes.subarray(0, 12));
    decipher.setAAD(binding);
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]);
};
async function sealRecoverySecret(userId, identityKey, backupPublicKey, secret) {
    const binding = aad(userId, identityKey, backupPublicKey);
    const bytes = decode(secret, 32);
    try {
        return `v1.${encrypt(await recoveryMaster(), bytes, binding)}`;
    }
    finally {
        bytes.fill(0);
    }
}
async function openRecoverySecret(userId, identityKey, backupPublicKey, sealed) {
    try {
        const binding = aad(userId, identityKey, backupPublicKey);
        if (typeof sealed !== "string" || !sealed.startsWith("v1.") || sealed.length > 128)
            throw unavailable();
        const bytes = decrypt(await recoveryMaster(), sealed.slice(3), binding);
        if (bytes.length !== 32)
            throw unavailable();
        try {
            return bytes.toString("base64url");
        }
        finally {
            bytes.fill(0);
        }
    }
    catch {
        throw unavailable();
    }
}
const privateKeyFromBox = (secret, userId, label, box, curve, expectedPublic) => {
    const derived = Buffer.from((0, node_crypto_1.hkdfSync)("sha256", secret, Buffer.alloc(32), `fosscord-e2ee/v1/backup/${label}`, 32));
    let plaintext;
    try {
        plaintext = decrypt(derived, box, Buffer.from(`${label}\n${userId}`, "utf8"));
        const jwk = JSON.parse(plaintext.toString("utf8"));
        if (jwk.kty !== "OKP" || jwk.crv !== curve || typeof jwk.x !== "string" || typeof jwk.d !== "string")
            throw invalid();
        const seed = decode(jwk.d, 32);
        try {
            const prefix = Buffer.from(curve === "Ed25519" ? "302e020100300506032b657004220420" : "302e020100300506032b656e04220420", "hex");
            const key = (0, node_crypto_1.createPrivateKey)({
                key: Buffer.concat([prefix, seed]),
                format: "der",
                type: "pkcs8",
            });
            const publicKey = (0, node_crypto_1.createPublicKey)(key);
            const actual = decode(publicKey.export({ format: "jwk" }).x, 32);
            if (!(0, node_crypto_1.timingSafeEqual)(actual, decode(jwk.x, 32)) || !(0, node_crypto_1.timingSafeEqual)(actual, decode(expectedPublic, 32)))
                throw invalid();
            return publicKey;
        }
        finally {
            seed.fill(0);
        }
    }
    finally {
        plaintext?.fill(0);
        derived.fill(0);
    }
};
function validateBackupSecret(userId, backup, secret) {
    let bytes;
    try {
        account(userId, backup.identity_key);
        bytes = decode(secret, 32);
        const identity = privateKeyFromBox(bytes, userId, "identity", backup.wrapped_identity, "Ed25519", backup.identity_key);
        privateKeyFromBox(bytes, userId, "backup-key", backup.wrapped_backup_key, "X25519", backup.backup_public_key);
        const signature = decode(backup.backup_key_signature, 64);
        return (0, node_crypto_1.verify)(null, Buffer.from(`fosscord-e2ee/v1/backup-key\n${userId}\n${backup.backup_public_key}`, "utf8"), identity, signature);
    }
    catch {
        return false;
    }
    finally {
        bytes?.fill(0);
    }
}
function recoveryProof(userId, identityKey, version, deviceId, secret) {
    account(userId, identityKey);
    if (!Number.isSafeInteger(version) || version < 1)
        throw invalid();
    decode(deviceId, 16);
    const bytes = decode(secret, 32);
    try {
        return `fosscord-e2ee/v1/server-recovery\n${userId}\n${identityKey}\n${version}\n${deviceId}\n${(0, node_crypto_1.createHash)("sha256").update(bytes).digest("base64url")}`;
    }
    finally {
        bytes.fill(0);
    }
}
//# sourceMappingURL=e2eeRecovery.js.map