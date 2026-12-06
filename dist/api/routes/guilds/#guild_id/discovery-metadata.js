"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const database_1 = require("@spacebar/database");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id } = req.params;
    res.json((0, Discovery_1.discoveryMetadataResponse)(await database_1.Guild.findOneOrFail({ where: { id: guild_id } })));
});
const checkKeywords = (raw) => {
    if (raw === null)
        return null;
    if (!Array.isArray(raw) || raw.some((keyword) => typeof keyword !== "string"))
        throw new HTTPError_1.HTTPError("Keywords must be a list of words", 400);
    if (raw.length > util_1.DISCOVERY_MAX_KEYWORDS)
        throw new HTTPError_1.HTTPError(`A server can have at most ${util_1.DISCOVERY_MAX_KEYWORDS} keywords`, 400);
    if (raw.some((keyword) => keyword.trim().length > util_1.DISCOVERY_KEYWORD_LENGTH))
        throw new HTTPError_1.HTTPError(`Each keyword can be at most ${util_1.DISCOVERY_KEYWORD_LENGTH} characters`, 400);
    return (0, util_1.discoveryKeywords)(raw);
};
router.patch("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    (0, fieldCaps_1.discoveryMetadataCaps)(body);
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const current = (0, Discovery_1.discoveryMetadata)(guild);
    if (body.primary_category_id != null) {
        if (!Number.isInteger(body.primary_category_id) || !(await database_1.Categories.exists({ where: { id: body.primary_category_id } })))
            throw new HTTPError_1.HTTPError("Unknown discovery category", 400);
    }
    guild.discovery_metadata = {
        primary_category_id: body.primary_category_id ?? current.primary_category_id,
        keywords: body.keywords !== undefined ? checkKeywords(body.keywords) : current.keywords,
        emoji_discoverability_enabled: body.emoji_discoverability_enabled ?? current.emoji_discoverability_enabled,
        partner_actioned_timestamp: null,
        partner_application_timestamp: null,
        is_published: current.is_published,
        reasons_to_join: body.reasons_to_join ?? current.reasons_to_join,
        social_links: body.social_links !== undefined ? body.social_links : current.social_links,
        about: body.about !== undefined ? body.about : current.about,
        category_ids: current.category_ids.filter((id) => id !== (body.primary_category_id ?? current.primary_category_id)),
    };
    if (body.primary_category_id != null)
        guild.primary_category_id = body.primary_category_id;
    await guild.save();
    await (0, Discovery_1.indexDiscoveryGuild)(guild.id);
    res.json((0, Discovery_1.discoveryMetadataResponse)(guild));
});
exports.default = router;
//# sourceMappingURL=discovery-metadata.js.map