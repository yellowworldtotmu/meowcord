"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const blob = (value, max) => typeof value === "string" && value.length > 0 && value.length <= max && /^[A-Za-z0-9_-]+$/.test(value);
const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const checkSecret = (body, allowEmpty) => {
    const kdf = body.kdf;
    const argon = body.mode === "password" && kdf?.name === "argon2id" && inRange(kdf.memory, 19456, 1048576) && inRange(kdf.iterations, 1, 10) && inRange(kdf.parallelism, 1, 4);
    const hkdf = body.mode === "recovery" && kdf?.name === "hkdf-sha256";
    if (!argon && !hkdf)
        throw util_1.E2eeErrors.INVALID_BACKUP;
    if (!(0, util_1.decodeKey)(body.salt, 16))
        throw util_1.E2eeErrors.INVALID_BACKUP;
    if (body.wrapped_secret === null ? !allowEmpty : !blob(body.wrapped_secret, 128))
        throw util_1.E2eeErrors.INVALID_BACKUP;
    if (!Number.isInteger(body.version) || body.version < 0)
        throw util_1.E2eeErrors.INVALID_BACKUP;
};
const save = async (manager, userId, version, fields) => {
    const updated_at = new Date();
    if (version === 0) {
        try {
            await manager.insert(database_1.E2eeKeyBackup, { ...fields, user_id: userId, version: 1, updated_at });
        }
        catch {
            throw util_1.E2eeErrors.BACKUP_CONFLICT;
        }
    }
    else {
        const result = await manager.update(database_1.E2eeKeyBackup, { user_id: userId, version }, { ...fields, version: version + 1, updated_at });
        if (!result.affected)
            throw util_1.E2eeErrors.BACKUP_CONFLICT;
    }
    return (await manager.findOneOrFail(database_1.E2eeKeyBackup, { where: { user_id: userId } })).toPublic();
};
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    responses: { 200: { body: "E2eeBackupResponse" } },
}), async (req, res) => {
    const backup = await database_1.E2eeKeyBackup.findOne({ where: { user_id: req.user_id } });
    res.json(backup?.toPublic() ?? null);
});
router.put("/", (0, util_1.e2eeRateLimit)("e2ee_backup", 10, 3600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeBackupSchema",
    responses: {
        200: { body: "E2eeBackupResponse" },
        400: { body: "APIErrorResponse" },
        409: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const body = req.body;
    checkSecret(body, true);
    if (!blob(body.wrapped_identity, 512) || !blob(body.wrapped_backup_key, 512) || !(0, util_1.decodeKey)(body.backup_public_key, 32))
        throw util_1.E2eeErrors.INVALID_BACKUP;
    const result = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const identity = await manager.findOne(database_1.E2eeIdentity, { where: { user_id: req.user_id } });
        if (!identity)
            throw util_1.E2eeErrors.NO_IDENTITY;
        if (body.identity_key !== identity.public_key)
            throw util_1.E2eeErrors.INVALID_BACKUP;
        if (!(0, util_1.verifyEd25519)(identity.public_key, (0, util_1.e2eeBackupKeyMessage)(req.user_id, body.backup_public_key), body.backup_key_signature))
            throw util_1.E2eeErrors.INVALID_SIGNATURE;
        const fields = {
            mode: body.mode,
            kdf: body.kdf,
            salt: body.salt,
            wrapped_secret: body.wrapped_secret,
            identity_key: body.identity_key,
            wrapped_identity: body.wrapped_identity,
            backup_public_key: body.backup_public_key,
            backup_key_signature: body.backup_key_signature,
            wrapped_backup_key: body.wrapped_backup_key,
        };
        return save(manager, req.user_id, body.version, fields);
    });
    res.json(result);
});
router.patch("/", (0, util_1.e2eeRateLimit)("e2ee_backup", 10, 3600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeBackupSecretSchema",
    responses: {
        200: { body: "E2eeBackupResponse" },
        400: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
        409: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const body = req.body;
    checkSecret(body, false);
    const result = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        if (!(await manager.findOne(database_1.E2eeKeyBackup, { where: { user_id: req.user_id }, select: { user_id: true } })))
            throw util_1.E2eeErrors.NO_BACKUP;
        return save(manager, req.user_id, body.version, {
            mode: body.mode,
            kdf: body.kdf,
            salt: body.salt,
            wrapped_secret: body.wrapped_secret,
        });
    });
    res.json(result);
});
router.put("/trust", (0, util_1.e2eeRateLimit)("e2ee_trust", 60, 600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeTrustSchema",
    responses: {
        200: { body: "E2eeTrustResponse" },
        400: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
        409: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const body = req.body;
    if (!Number.isInteger(body.version) || body.version < 0 || !blob(body.data, 65536))
        throw util_1.E2eeErrors.INVALID_BACKUP;
    await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        if (!(await manager.findOne(database_1.E2eeKeyBackup, { where: { user_id: req.user_id }, select: { user_id: true } })))
            throw util_1.E2eeErrors.NO_BACKUP;
        const result = await manager.update(database_1.E2eeKeyBackup, { user_id: req.user_id, trust_version: body.version }, { trust: body.data, trust_version: body.version + 1 });
        if (!result.affected)
            throw util_1.E2eeErrors.BACKUP_CONFLICT;
    });
    const trust = { version: body.version + 1, data: body.data };
    await (0, util_2.emitEvent)({
        event: "E2EE_TRUST_UPDATE",
        user_id: req.user_id,
        data: { version: trust.version },
    });
    res.json(trust);
});
exports.default = router;
//# sourceMappingURL=index.js.map