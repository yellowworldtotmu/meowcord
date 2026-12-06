"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const STAGES = ["request", "offer", "reveal", "approve", "deny", "cancel", "invite"];
const APPROVER_STAGES = ["offer", "approve", "deny", "invite"];
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_link", 60, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeLinkSchema",
    responses: { 204: {}, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const body = req.body;
    if (!STAGES.includes(body.stage) || typeof body.request_id !== "string" || !/^[A-Za-z0-9_-]{16,64}$/.test(body.request_id))
        throw util_1.E2eeErrors.INVALID_LINK;
    const needs = {
        request: () => !!(0, util_1.decodeKey)(body.commit, 32),
        offer: () => !!body.to_device && !!(0, util_1.decodeKey)(body.public_key, 32),
        reveal: () => !!body.to_device && !!(0, util_1.decodeKey)(body.public_key, 32),
        approve: () => !!body.to_device && !!(0, util_1.decodeKey)(body.iv, 12) && typeof body.ct === "string" && /^[A-Za-z0-9_-]{16,256}$/.test(body.ct),
        deny: () => !!body.to_device,
        cancel: () => true,
        invite: () => !!body.to_device,
    }[body.stage];
    if (!needs())
        throw util_1.E2eeErrors.INVALID_LINK;
    if (body.name !== undefined && (typeof body.name !== "string" || body.name.length > 64))
        throw util_1.E2eeErrors.INVALID_LINK;
    const ids = [...new Set([body.device_id, body.to_device].filter((id) => typeof id === "string"))];
    const devices = await database_1.E2eeDevice.find({
        where: { id: (0, typeorm_1.In)(ids), user_id: req.user_id, status: (0, typeorm_1.Not)("revoked") },
    });
    if (devices.length !== ids.length)
        throw util_1.E2eeErrors.UNKNOWN_DEVICE;
    const sender = devices.find((d) => d.id === body.device_id);
    if (APPROVER_STAGES.includes(body.stage) && sender.status !== "active")
        throw util_1.E2eeErrors.UNKNOWN_DEVICE;
    const data = {
        request_id: body.request_id,
        stage: body.stage,
        device_id: body.device_id,
        to_device: body.to_device ?? null,
        name: body.stage === "request" ? (body.name ?? sender.name ?? null) : null,
        commit: body.commit ?? null,
        public_key: body.public_key ?? null,
        iv: body.iv ?? null,
        ct: body.ct ?? null,
    };
    await (0, util_2.emitEvent)({
        event: body.stage === "request" ? "E2EE_LINK_REQUEST" : "E2EE_LINK_RESPONSE",
        user_id: req.user_id,
        data,
    });
    const denied = body.stage === "deny" ? devices.find((d) => d.id === body.to_device && d.status === "pending") : undefined;
    if (denied) {
        await (0, util_1.revokeE2eeDevices)([denied]);
        await (0, util_1.endE2eeDeviceSession)(denied, req.session?.session_id, "E2EE login denied");
        await (0, util_1.emitE2eeUserEvent)("E2EE_DEVICES_UPDATE", req.user_id);
    }
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=link.js.map