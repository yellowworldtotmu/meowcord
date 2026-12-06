"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const toResponse = (channel) => ({
    channel_id: channel.id,
    enabled: channel.e2ee_enabled_at != null,
    enabled_at: channel.e2ee_enabled_at?.toISOString() ?? null,
});
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    permission: "VIEW_CHANNEL",
    responses: { 200: { body: "ChannelE2eeResponse" } },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
    await database_1.Channel.ensureDefaultPrivateEncryption(channel, req.user_id);
    res.json(toResponse(channel));
});
router.put("/", (0, util_1.e2eeRateLimit)("e2ee_channel", 10, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    permission: "VIEW_CHANNEL",
    requestBody: "ChannelE2eeUpdateSchema",
    responses: { 200: { body: "ChannelE2eeResponse" }, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { channel_id } = req.params;
    const { enabled } = req.body;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    if (!(0, util_1.isE2eeChannelType)(channel.type))
        throw util_1.E2eeErrors.UNSUPPORTED;
    await database_1.Channel.ensureDefaultPrivateEncryption(channel, req.user_id);
    if (!enabled) {
        if (channel.e2ee_enabled_at)
            throw util_1.E2eeErrors.CANNOT_DISABLE;
        return res.json(toResponse(channel));
    }
    if (channel.e2ee_enabled_at)
        return res.json(toResponse(channel));
    const members = channel.recipients?.map((r) => r.user_id) ?? [];
    const devices = (await (0, util_1.e2eeDevicesOf)(members, { channel_id: channel.id })).filter((d) => d.status === "active");
    const missing = members.filter((id) => !devices.some((d) => d.user_id === id));
    if (missing.length)
        return res.status(400).json({
            code: util_1.E2eeErrors.RECIPIENT_NO_DEVICES.code,
            message: util_1.E2eeErrors.RECIPIENT_NO_DEVICES.message,
            user_ids: missing,
        });
    channel.e2ee_enabled_at = new Date();
    await database_1.Channel.update({ id: channel.id }, { e2ee_enabled_at: channel.e2ee_enabled_at });
    const data = { ...toResponse(channel), user_id: req.user_id };
    await Promise.all(members.map((id) => (0, util_2.emitEvent)({ event: "CHANNEL_E2EE_UPDATE", user_id: id, data })));
    await database_1.Channel.sendSystemMessage(channel, req.user_id, schemas_1.MessageType.E2EE_ENABLED);
    res.json(toResponse(channel));
});
exports.default = router;
//# sourceMappingURL=e2ee.js.map