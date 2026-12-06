"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const invite_code = typeof req.query.invite_code === "string" ? req.query.invite_code : null;
    if (invite_code && (0, util_1.isApplyGuild)(guild.features) && !(await database_1.Member.exists({ where: { id: req.user_id, guild_id } }))) {
        const invite = await database_1.Invite.findOne({ where: { code: invite_code, guild_id } });
        if (invite && !invite.isExpired())
            await (0, util_1.startJoinRequest)(guild_id, req.user_id);
    }
    res.json({
        ...(guild.member_verification ?? { version: null, form_fields: [], description: null }),
        ...(req.query.with_guild === "true" && {
            guild: {
                ...guild.toInviteGuild(),
                approximate_member_count: guild.member_count,
                approximate_presence_count: guild.presence_count ?? 0,
            },
        }),
    });
});
router.patch("/", (0, middlewares_1.route)({ requestBody: "GuildMemberVerificationModifySchema", permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const wasApply = (0, util_1.isApplyGuild)(guild.features);
    const featuresBefore = guild.features.join();
    guild.member_verification = {
        version: new Date().toISOString(),
        form_fields: body.form_fields ?? guild.member_verification?.form_fields ?? [],
        description: body.description !== undefined ? body.description : (guild.member_verification?.description ?? null),
    };
    if (body.enabled !== undefined) {
        guild.features = guild.features.filter((feature) => feature !== "MEMBER_VERIFICATION_GATE_ENABLED");
        if (body.enabled)
            guild.features.push("MEMBER_VERIFICATION_GATE_ENABLED");
    }
    if (body.form_fields) {
        guild.features = guild.features.filter((feature) => feature !== "MEMBER_VERIFICATION_MANUAL_APPROVAL");
        if ((0, util_1.needsManualApproval)(guild.member_verification.form_fields))
            guild.features.push("MEMBER_VERIFICATION_MANUAL_APPROVAL");
    }
    await guild.save();
    if (guild.features.join() !== featuresBefore)
        await database_1.Guild.emitUpdate(guild_id);
    if (wasApply && !(0, util_1.isApplyGuild)(guild.features))
        await (0, util_1.bulkActionJoinRequests)(guild_id, req.user_id, body.bulk_action === "REJECTED" ? "REJECTED" : "APPROVED");
    res.json(guild.member_verification);
});
exports.default = router;
//# sourceMappingURL=member-verification.js.map