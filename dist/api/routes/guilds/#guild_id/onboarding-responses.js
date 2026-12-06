"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
const COMPLETED_ONBOARDING = 1 << 1;
const STARTED_ONBOARDING = 1 << 3;
const handler = async (req, res) => {
    const { guild_id } = req.params;
    (0, fieldCaps_1.onboardingResponsesCaps)(req.body);
    const body = req.body;
    const [guild, member] = await Promise.all([
        database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, onboarding: true } }),
        database_1.Member.findOneOrFail({
            where: { id: req.user_id, guild_id },
            relations: { roles: true, user: true },
        }),
    ]);
    const responses = {
        onboarding_responses: body.onboarding_responses ?? [],
        onboarding_prompts_seen: body.onboarding_prompts_seen ?? {},
        onboarding_responses_seen: body.onboarding_responses_seen ?? {},
    };
    const options = (guild.onboarding?.prompts ?? []).flatMap((prompt) => prompt.options);
    const selected = options.filter((option) => responses.onboarding_responses.includes(option.id));
    const onboardingRoles = new Set(options.flatMap((option) => option.role_ids ?? []));
    const wantedRoles = new Set(selected.flatMap((option) => option.role_ids ?? []));
    const existingRoles = wantedRoles.size ? await database_1.Role.find({ where: { id: (0, typeorm_1.In)([...wantedRoles]), guild_id, managed: false }, select: { id: true } }) : [];
    member.roles = [...member.roles.filter((role) => !onboardingRoles.has(role.id)), ...existingRoles];
    member.onboarding_responses = responses;
    member.flags = ((member.flags ?? 0) | COMPLETED_ONBOARDING | STARTED_ONBOARDING) >>> 0;
    await member.save();
    await (0, util_1.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data: {
            ...member.toPublicMember(),
            guild_id,
            user: member.user.toPublicUser(),
            roles: member.roles.map((role) => role.id).filter((id) => id !== guild_id),
        },
    });
    res.json({ guild_id, user_id: req.user_id, ...responses });
};
router.post("/", (0, middlewares_1.route)({}), handler);
router.put("/", (0, middlewares_1.route)({}), handler);
exports.default = router;
//# sourceMappingURL=onboarding-responses.js.map