"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const e2eeRecovery_1 = require("@spacebar/api/util/utility/e2eeRecovery");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const trusted = () => {
    if (util_2.Config.get().limits.e2ee.trustServerByDefault === false)
        throw util_1.E2eeErrors.UNSUPPORTED;
};
router.get("/", (0, util_1.e2eeRateLimit)("e2ee_recovery_status", 60, 60), (0, middlewares_1.route)({ spacebarOnly: true, responses: { 200: { body: "E2eeRecoveryStatusResponse" } } }), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    trusted();
    const status = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const identity = await manager.findOne(database_1.E2eeIdentity, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        const backup = await manager.findOne(database_1.E2eeKeyBackup, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        const recovery = await manager.findOne(database_1.E2eeRecovery, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        if (!identity ||
            !backup ||
            !recovery ||
            identity.public_key !== backup.identity_key ||
            recovery.identity_key !== backup.identity_key ||
            recovery.backup_public_key !== backup.backup_public_key)
            return { ready: false };
        try {
            const secret = await (0, e2eeRecovery_1.openRecoverySecret)(req.user_id, recovery.identity_key, recovery.backup_public_key, recovery.encrypted_secret);
            if (!(0, e2eeRecovery_1.validateBackupSecret)(req.user_id, backup, secret))
                return { ready: false };
        }
        catch {
            return { ready: false };
        }
        trusted();
        return {
            ready: true,
            identity_key: backup.identity_key,
            backup_public_key: backup.backup_public_key,
            backup_version: backup.version,
        };
    });
    res.json(status);
});
router.put("/", (0, util_1.e2eeRateLimit)("e2ee_recovery_upload", 20, 3600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeRecoverySchema",
    responses: { 204: {}, 400: { body: "APIErrorResponse" }, 409: { body: "APIErrorResponse" } },
}), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    trusted();
    const body = req.body;
    if (!(0, util_1.decodeKey)(body.backup_secret, 32) || !Number.isInteger(body.backup_version) || body.backup_version < 1)
        throw util_1.E2eeErrors.INVALID_BACKUP;
    await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const identity = await manager.findOne(database_1.E2eeIdentity, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_write" },
        });
        const backup = await manager.findOne(database_1.E2eeKeyBackup, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_write" },
        });
        if (!identity || !backup)
            throw util_1.E2eeErrors.NO_BACKUP;
        if (identity.public_key !== body.identity_key || backup.identity_key !== identity.public_key || backup.version !== body.backup_version)
            throw util_1.E2eeErrors.BACKUP_CONFLICT;
        const device = await manager.findOne(database_1.E2eeDevice, {
            where: { id: body.device_id, user_id: req.user_id },
            lock: { mode: "pessimistic_write" },
        });
        if (!device || device.status !== "active" || !req.session?.session_id || device.session_id !== req.session.session_id)
            throw util_1.E2eeErrors.UNKNOWN_DEVICE;
        if (!device.identity_signature || !(0, util_1.verifyEd25519)(identity.public_key, (0, util_1.e2eeDeviceMessage)(req.user_id, device.id, device.signing_key), device.identity_signature))
            throw util_1.E2eeErrors.INVALID_SIGNATURE;
        if (!(0, util_1.verifyEd25519)(identity.public_key, (0, e2eeRecovery_1.recoveryProof)(req.user_id, body.identity_key, body.backup_version, body.device_id, body.backup_secret), body.signature))
            throw util_1.E2eeErrors.INVALID_SIGNATURE;
        if (!(0, e2eeRecovery_1.validateBackupSecret)(req.user_id, backup, body.backup_secret))
            throw util_1.E2eeErrors.INVALID_BACKUP;
        const encrypted_secret = await (0, e2eeRecovery_1.sealRecoverySecret)(req.user_id, identity.public_key, backup.backup_public_key, body.backup_secret);
        trusted();
        await manager.upsert(database_1.E2eeRecovery, {
            user_id: req.user_id,
            identity_key: identity.public_key,
            backup_public_key: backup.backup_public_key,
            backup_version: backup.version,
            encrypted_secret,
            updated_at: new Date(),
        }, ["user_id"]);
    });
    res.sendStatus(204);
});
router.post("/recover", (0, util_1.e2eeRateLimit)("e2ee_recovery_password", 10, 600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eePasswordSchema",
    responses: {
        200: { body: "E2eeRecoveryResponse" },
        400: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    trusted();
    const password = req.body.password;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, data: true },
    });
    if (typeof password !== "string" || !user.data?.hash || !(await bcrypt_1.default.compare(password, user.data.hash)))
        throw (0, util_1.passwordMismatch)();
    const backup_secret = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const currentUser = await manager.findOne(database_1.User, {
            where: { id: req.user_id },
            select: { id: true, data: true },
            lock: { mode: "pessimistic_read" },
        });
        if (!currentUser || currentUser.data.hash !== user.data.hash)
            throw (0, util_1.passwordMismatch)();
        const identity = await manager.findOne(database_1.E2eeIdentity, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        const backup = await manager.findOne(database_1.E2eeKeyBackup, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        const recovery = await manager.findOne(database_1.E2eeRecovery, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_read" },
        });
        if (!identity || !backup || !recovery)
            throw util_1.E2eeErrors.NO_BACKUP;
        if (identity.public_key !== recovery.identity_key || backup.identity_key !== recovery.identity_key || backup.backup_public_key !== recovery.backup_public_key)
            throw util_1.E2eeErrors.BACKUP_CONFLICT;
        const secret = await (0, e2eeRecovery_1.openRecoverySecret)(req.user_id, recovery.identity_key, recovery.backup_public_key, recovery.encrypted_secret);
        if (!(0, e2eeRecovery_1.validateBackupSecret)(req.user_id, backup, secret))
            throw util_1.E2eeErrors.INVALID_BACKUP;
        trusted();
        return secret;
    });
    res.json({ backup_secret });
});
exports.default = router;
//# sourceMappingURL=escrow.js.map