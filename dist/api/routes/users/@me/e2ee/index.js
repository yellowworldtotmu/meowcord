"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const state = async (userId) => {
    const [users, channels] = await Promise.all([(0, util_1.e2eeUserKeys)([userId]), (0, util_1.e2eeChannelIdsFor)(userId)]);
    return { ...users[userId], channels, private_by_default: true };
};
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    responses: { 200: { body: "E2eeStateResponse" } },
}), async (req, res) => {
    const deviceId = typeof req.query.device_id === "string" ? req.query.device_id : null;
    const sessionId = req.session?.session_id;
    if (deviceId && sessionId)
        await database_1.E2eeDevice.update({ id: deviceId, user_id: req.user_id, status: (0, typeorm_1.Not)("revoked") }, { session_id: sessionId });
    if (await (0, util_1.pruneE2eeDevices)(req.user_id))
        await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    const current = await state(req.user_id);
    res.json({ ...current, devices: await (0, util_1.withE2eeSessions)(req.user_id, current.devices) });
});
const checkPassword = async (userId, password) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: userId },
        select: { id: true, data: true },
    });
    if (typeof password !== "string" || !user.data?.hash || !(await bcrypt_1.default.compare(password, user.data.hash)))
        throw (0, util_1.passwordMismatch)();
    return user.data.hash;
};
router.post("/password", (0, util_1.e2eeRateLimit)("e2ee_password", 10, 600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eePasswordSchema",
    responses: { 204: {}, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    await checkPassword(req.user_id, req.body.password);
    res.sendStatus(204);
});
router.post("/reset", (0, util_1.e2eeRateLimit)("e2ee_reset", 5, 3600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeResetSchema",
    responses: { 200: { body: "E2eeStateResponse" }, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { password, public_key } = req.body;
    const verifiedHash = await checkPassword(req.user_id, password);
    if (!(0, util_1.decodeKey)(public_key, 32))
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
    await (0, util_1.withE2eeMutation)(req.user_id, async (manager, user) => {
        if (user.data.hash !== verifiedHash)
            throw (0, util_1.passwordMismatch)();
        await manager.findOne(database_1.E2eeIdentity, {
            where: { user_id: req.user_id },
            lock: { mode: "pessimistic_write" },
        });
        await manager.update(database_1.E2eeDevice, { user_id: req.user_id, status: (0, typeorm_1.Not)("revoked") }, { status: "revoked", revoked_at: new Date() });
        await manager.delete(database_1.E2eeRecovery, { user_id: req.user_id });
        await manager.delete(database_1.E2eeBackupKey, { user_id: req.user_id });
        await manager.delete(database_1.E2eeKeyBackup, { user_id: req.user_id });
        await manager.delete(database_1.E2eeIdentity, { user_id: req.user_id });
        await manager.insert(database_1.E2eeIdentity, {
            user_id: req.user_id,
            public_key,
            previous_key: null,
            rotation_signature: null,
            created_at: new Date(),
        });
    });
    await (0, util_1.emitE2eeUserEvent)("E2EE_IDENTITY_UPDATE", req.user_id);
    await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    res.json(await state(req.user_id));
});
router.put("/identity", (0, util_1.e2eeRateLimit)("e2ee_identity", 5, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeIdentityUpdateSchema",
    responses: {
        200: { body: "E2eeStateResponse" },
        400: { body: "APIErrorResponse" },
        409: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { public_key, previous_signature, devices: signatures } = req.body;
    if (!(0, util_1.decodeKey)(public_key, 32))
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
    if ((signatures?.length ?? 0) > 64)
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
    const changed = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const existing = await manager.findOne(database_1.E2eeIdentity, { where: { user_id: req.user_id } });
        if (!existing) {
            const identity = manager.create(database_1.E2eeIdentity, {
                user_id: req.user_id,
                public_key,
                previous_key: null,
                rotation_signature: null,
                created_at: new Date(),
            });
            await manager.save(identity);
            return 1;
        }
        else if (existing.public_key !== public_key) {
            if (!previous_signature || !(0, util_1.verifyEd25519)(existing.public_key, (0, util_1.e2eeRotationMessage)(req.user_id, existing.public_key, public_key), previous_signature))
                throw util_1.E2eeErrors.IDENTITY_EXISTS;
            const devices = await manager.find(database_1.E2eeDevice, {
                where: { user_id: req.user_id, status: (0, typeorm_1.Not)("revoked") },
            });
            for (const device of devices) {
                const signature = signatures?.find((s) => s.device_id === device.id)?.identity_signature;
                const valid = !!signature && (0, util_1.verifyEd25519)(public_key, (0, util_1.e2eeDeviceMessage)(req.user_id, device.id, device.signing_key), signature);
                device.identity_signature = valid ? signature : null;
                device.status = valid ? "active" : "pending";
            }
            await manager.update(database_1.E2eeIdentity, { user_id: req.user_id }, { public_key, previous_key: existing.public_key, rotation_signature: previous_signature });
            if (devices.length)
                await manager.save(devices);
            return 2;
        }
        return 0;
    });
    if (changed)
        await (0, util_1.emitE2eeUserEvent)("E2EE_IDENTITY_UPDATE", req.user_id);
    if (changed === 2)
        await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    res.json(await state(req.user_id));
});
exports.default = router;
//# sourceMappingURL=index.js.map