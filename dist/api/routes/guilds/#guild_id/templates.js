"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const loadGuild = (guild_id) => database_1.Guild.findOneOrFail({
    where: { id: guild_id },
    select: {
        id: true,
        name: true,
        description: true,
        region: true,
        verification_level: true,
        default_message_notifications: true,
        explicit_content_filter: true,
        preferred_locale: true,
        afk_timeout: true,
        afk_channel_id: true,
        system_channel_id: true,
        system_channel_flags: true,
        channel_ordering: true,
    },
    relations: { roles: true, channels: { available_tags: true } },
});
const withDirty = async (template) => {
    const serialized = database_1.Template.serializeGuild(await loadGuild(template.source_guild_id));
    const canonical = (value) => JSON.stringify(value, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
    return {
        ...template.toJSON(),
        is_dirty: canonical(serialized) !== canonical(template.serialized_source_guild),
    };
};
const findTemplate = (code, guild_id) => database_1.Template.findOneOrFail({
    where: { code, source_guild_id: guild_id },
    relations: { creator: true },
});
router.get("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "APITemplateArray",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const templates = await database_1.Template.find({
        where: { source_guild_id: guild_id },
        relations: { creator: true },
    });
    return res.json(await Promise.all(templates.map(withDirty)));
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "TemplateCreateSchema",
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "Template",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const { name, description } = req.body;
    if (await database_1.Template.exists({ where: { source_guild_id: guild_id } }))
        throw util_1.DiscordApiErrors.GUILD_ALREADY_HAS_TEMPLATE;
    const template = await database_1.Template.create({
        name,
        description,
        code: database_1.Template.generateCode(),
        usage_count: 0,
        creator_id: req.user_id,
        created_at: new Date(),
        updated_at: new Date(),
        source_guild_id: guild_id,
        serialized_source_guild: database_1.Template.serializeGuild(await loadGuild(guild_id)),
    }).save();
    res.json({ ...(await findTemplate(template.code, guild_id)).toJSON(), is_dirty: false });
});
router.delete("/:code", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: { body: "Template" },
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { code, guild_id } = req.params;
    const template = await findTemplate(code, guild_id);
    await database_1.Template.delete({ code, source_guild_id: guild_id });
    res.json(template.toJSON());
});
router.put("/:code", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: { body: "Template" },
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { code, guild_id } = req.params;
    const template = await findTemplate(code, guild_id);
    template.serialized_source_guild = database_1.Template.serializeGuild(await loadGuild(guild_id));
    template.updated_at = new Date();
    await template.save();
    res.json({ ...template.toJSON(), is_dirty: false });
});
router.patch("/:code", (0, middlewares_1.route)({
    requestBody: "TemplateModifySchema",
    permission: "MANAGE_GUILD",
    responses: {
        200: { body: "Template" },
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { code, guild_id } = req.params;
    const { name, description } = req.body;
    const template = await findTemplate(code, guild_id);
    if (name !== undefined)
        template.name = name;
    if (description !== undefined)
        template.description = description;
    template.updated_at = new Date();
    await template.save();
    res.json(await withDirty(template));
});
exports.default = router;
//# sourceMappingURL=templates.js.map