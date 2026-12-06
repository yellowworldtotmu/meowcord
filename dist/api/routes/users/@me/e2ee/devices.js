"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const registrationLimit = (0, util_1.e2eeRateLimit)("e2ee_devices", () => (0, util_1.e2eeLimits)().deviceRegistrationsPerHour, 3600);
const updateLimit = (0, util_1.e2eeRateLimit)("e2ee_device_updates", () => (0, util_1.e2eeLimits)().deviceUpdatesPerHour, 3600);
const limitNewDevices = async (req, res, next) => {
    const deviceId = req.body?.device_id;
    const known = typeof deviceId === "string" && (await database_1.E2eeDevice.exists({ where: { id: deviceId, user_id: req.user_id } }));
    return (known ? updateLimit : registrationLimit)(req, res, next);
};
const checkPrekey = (deviceId, signingKey, prekey) => {
    if (!Number.isInteger(prekey.id) || prekey.id < 0 || !(0, util_1.decodeKey)(prekey.public_key, 32))
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
    if (!(0, util_1.verifyEd25519)(signingKey, (0, util_1.e2eePrekeyMessage)(deviceId, prekey.id, prekey.public_key), prekey.signature))
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
};
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    responses: { 200: { body: "E2eeUserKeysResponse" } },
}), async (req, res) => {
    res.json((await (0, util_1.e2eeUserKeys)([req.user_id]))[req.user_id]);
});
router.post("/", limitNewDevices, (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeDeviceCreateSchema",
    responses: { 200: { body: "E2eeDeviceResponse" }, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const body = req.body;
    if (!(0, util_1.decodeKey)(body.signing_key, 32) || (0, util_1.e2eeDeviceId)(body.signing_key) !== body.device_id)
        throw util_1.E2eeErrors.INVALID_SIGNATURE;
    checkPrekey(body.device_id, body.signing_key, body.prekey);
    const device = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const identity = await manager.findOne(database_1.E2eeIdentity, { where: { user_id: req.user_id } });
        if (!identity)
            throw util_1.E2eeErrors.NO_IDENTITY;
        const signed = !!body.identity_signature && (0, util_1.verifyEd25519)(identity.public_key, (0, util_1.e2eeDeviceMessage)(req.user_id, body.device_id, body.signing_key), body.identity_signature);
        if (body.identity_signature && !signed)
            throw util_1.E2eeErrors.INVALID_SIGNATURE;
        const existing = await manager.findOne(database_1.E2eeDevice, { where: { id: body.device_id } });
        if (existing && (existing.user_id !== req.user_id || existing.status === "revoked"))
            throw util_1.E2eeErrors.UNKNOWN_DEVICE;
        const now = new Date();
        const device = existing ??
            manager.create(database_1.E2eeDevice, {
                id: body.device_id,
                user_id: req.user_id,
                signing_key: body.signing_key,
                created_at: now,
                revoked_at: null,
            });
        device.identity_signature = signed ? body.identity_signature : (existing?.identity_signature ?? null);
        device.status = device.identity_signature ? "active" : "pending";
        device.name = body.name?.slice(0, 64) ?? existing?.name ?? null;
        device.prekey_id = body.prekey.id;
        device.prekey_public = body.prekey.public_key;
        device.prekey_signature = body.prekey.signature;
        device.prekey_updated_at = now;
        device.session_id = req.session?.session_id ?? existing?.session_id ?? null;
        await manager.save(device);
        return device;
    });
    await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    res.json(device.toPublic());
});
router.put("/:device_id/prekey", (0, util_1.e2eeRateLimit)("e2ee_prekey", 10, 3600), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eePrekeySchema",
    responses: {
        200: { body: "E2eeDeviceResponse" },
        400: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { device_id } = req.params;
    const device = await (0, util_1.withE2eeMutation)(req.user_id, async (manager) => {
        const device = await manager.findOne(database_1.E2eeDevice, { where: { id: device_id, user_id: req.user_id } });
        if (!device || device.status === "revoked")
            throw new HTTPError_1.HTTPError("Unknown device", 404);
        const prekey = req.body;
        if (prekey.id <= device.prekey_id)
            throw util_1.E2eeErrors.INVALID_SIGNATURE;
        checkPrekey(device.id, device.signing_key, prekey);
        device.prekey_id = prekey.id;
        device.prekey_public = prekey.public_key;
        device.prekey_signature = prekey.signature;
        device.prekey_updated_at = new Date();
        await manager.save(device);
        return device;
    });
    await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    res.json(device.toPublic());
});
router.delete("/:device_id", (0, util_1.e2eeRateLimit)("e2ee_device_remove", 20, 600), (0, middlewares_1.route)({
    spacebarOnly: true,
    responses: { 204: {}, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { device_id } = req.params;
    const device = await database_1.E2eeDevice.findOne({ where: { id: device_id, user_id: req.user_id } });
    if (!device)
        throw new HTTPError_1.HTTPError("Unknown device", 404);
    await (0, util_1.revokeE2eeDevices)([device]);
    await (0, util_1.endE2eeDeviceSession)(device, req.session?.session_id, "E2EE device removed");
    await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=devices.js.map