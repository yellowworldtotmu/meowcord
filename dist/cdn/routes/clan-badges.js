"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("@spacebar/database");
const util_1 = require("../util");
const router = (0, express_1.Router)({ mergeParams: true });
const color = (value, fallback) => (value && /^#[0-9a-f]{3,8}$/i.test(value) ? value : fallback);
// previews for picking a badge (the admin panel), in any colours: /clan-badges/preview lists the badges,
// /clan-badges/preview/<badge>?primary=%23rrggbb&secondary=%23rrggbb draws one. Registered before /:guild_id/:hash
// the list and previews change whenever the instance's badges are edited, so they're only cached briefly
router.get("/preview", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.json((0, util_1.listClanBadges)());
});
router.get("/preview/:badge", (req, res) => {
    res.set("Cache-Control", "public, max-age=300");
    const size = Math.min(Math.max(Number(req.query.size) || 64, 8), 512);
    const badge = (0, util_1.renderClanBadge)(Number(req.params.badge), color(String(req.query.primary ?? ""), ""), color(String(req.query.secondary ?? ""), ""), size);
    if (!badge)
        return (0, util_1.setCacheControlNotFound)(req, res);
    res.set("Content-Type", "image/svg+xml");
    res.send(badge);
});
router.get("/:guild_id/:hash", util_1.setCacheControl, async (req, res) => {
    const { guild_id, hash } = req.params;
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
        select: { id: true, profile: true },
    });
    const profile = guild?.profile;
    if (!profile?.badge_hash || profile.badge_hash !== hash.split(".")[0])
        return (0, util_1.setCacheControlNotFound)(req, res);
    res.set("Content-Type", "image/svg+xml");
    const size = Math.min(Math.max(Number(req.query.size) || 64, 8), 512);
    const badge = (0, util_1.renderClanBadge)(profile.badge, color(profile.badge_color_primary, ""), color(profile.badge_color_secondary, ""), size);
    if (badge)
        return res.send(badge);
    // no badge templates (run `bun run generate:client`): a plain tile in the guild's colours
    const primary = color(profile.badge_color_primary, "#5865f2");
    const secondary = color(profile.badge_color_secondary, "#ffffff");
    res.send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges"><path fill="${primary}" d="M3 2h10v1h1v10h-1v1H3v-1H2V3h1z"/><path fill="${secondary}" d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1z"/></svg>`);
});
exports.default = router;
//# sourceMappingURL=clan-badges.js.map