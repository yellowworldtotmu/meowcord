"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const roleAuthorization_1 = require("@spacebar/api/util/utility/roleAuthorization");
const router = (0, express_1.Router)({ mergeParams: true });
const defaults = (guild_id, onboarding) => ({
    guild_id,
    prompts: onboarding?.prompts ?? [],
    default_channel_ids: onboarding?.default_channel_ids ?? [],
    enabled: onboarding?.enabled ?? false,
    mode: onboarding?.mode ?? 0,
    below_requirements: false,
});
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const [guild, member] = await Promise.all([
        database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, onboarding: true } }),
        database_1.Member.findOne({
            where: { id: req.user_id, guild_id },
            select: { id: true, onboarding_responses: true },
        }),
    ]);
    res.json({
        ...defaults(guild_id, guild.onboarding),
        responses: member?.onboarding_responses?.onboarding_responses ?? [],
        onboarding_prompts_seen: member?.onboarding_responses?.onboarding_prompts_seen ?? {},
        onboarding_responses_seen: member?.onboarding_responses?.onboarding_responses_seen ?? {},
    });
});
router.put("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id } = req.params;
    (0, fieldCaps_1.onboardingCaps)(req.body);
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const body = req.body;
    const onboarding = defaults(guild_id, { ...defaults(guild_id, guild.onboarding), ...body });
    onboarding.prompts = onboarding.prompts.map((prompt) => ({
        ...prompt,
        options: prompt.options.map((option) => ({
            ...option,
            emoji: option.emoji ?? (option.emoji_id || option.emoji_name ? { id: option.emoji_id, name: option.emoji_name, animated: option.emoji_animated } : null),
        })),
    }));
    const grantedRoles = (value) => new Set((value?.prompts ?? []).flatMap((prompt) => prompt.options ?? []).flatMap((option) => option.role_ids ?? []));
    const granted = grantedRoles(onboarding);
    const changedRoles = [...grantedRoles(guild.onboarding).symmetricDifference(granted)];
    if (changedRoles.length) {
        const authority = await (0, roleAuthorization_1.getRoleAuthority)(req.user_id, guild_id);
        const roles = await database_1.Role.find({ where: { id: (0, typeorm_1.In)(changedRoles), guild_id } });
        if (changedRoles.some((id) => granted.has(id) && !roles.some((role) => role.id === id)))
            throw util_1.DiscordApiErrors.UNKNOWN_ROLE;
        for (const role of roles)
            (0, roleAuthorization_1.assertRoleEditable)(authority, role);
    }
    guild.onboarding = onboarding;
    const features = new Set(guild.features);
    if (onboarding.enabled)
        features.add("GUILD_ONBOARDING").add("GUILD_ONBOARDING_EVER_ENABLED");
    else
        features.delete("GUILD_ONBOARDING");
    if (onboarding.prompts.length)
        features.add("GUILD_ONBOARDING_HAS_PROMPTS");
    else
        features.delete("GUILD_ONBOARDING_HAS_PROMPTS");
    const featuresChanged = features.size !== guild.features.length || [...features].some((f) => !guild.features.includes(f));
    guild.features = [...features];
    await guild.save();
    if (featuresChanged)
        await database_1.Guild.emitUpdate(guild_id);
    res.json(onboarding);
});
exports.default = router;
//# sourceMappingURL=onboarding.js.map