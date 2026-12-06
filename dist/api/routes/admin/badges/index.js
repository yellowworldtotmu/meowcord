"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveBadgeIcon = exports.serializeBadge = void 0;
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const serializeBadge = (badge, holders) => ({
    id: badge.id,
    description: badge.description,
    icon: badge.icon,
    link: badge.link ?? null,
    ...(holders !== undefined ? { holders } : {}),
});
exports.serializeBadge = serializeBadge;
// either an uploaded image or an existing icon hash (unknown hashes are proxied from discord's CDN)
const resolveBadgeIcon = async (body) => {
    if (body.icon_data) {
        const id = await (0, util_1.handleFile)("/badge-icons", body.icon_data);
        if (!id)
            throw new HTTPError_1.HTTPError("icon_data must be a data: URI image", 400);
        return id;
    }
    const icon = body.icon?.trim().replace(/\.png$/, "");
    if (icon !== undefined && !/^[a-zA-Z0-9_-]{1,64}$/.test(icon))
        throw new HTTPError_1.HTTPError("icon must be an icon hash", 400);
    return icon;
};
exports.resolveBadgeIcon = resolveBadgeIcon;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "List instance profile badges with how many users have each",
}), async (req, res) => {
    const badges = await database_1.Badge.find({ order: { description: "ASC" } });
    const counts = await database_1.User.query(`SELECT b.id, COUNT(u.id) AS holders FROM badges b LEFT JOIN users u ON ${(0, Sql_1.sqlArrayIncludes)("CAST(b.id AS bigint)", "u.badge_ids")} GROUP BY b.id`);
    res.json(badges.map((b) => (0, exports.serializeBadge)(b, Number(counts.find((c) => c.id === b.id)?.holders ?? 0))));
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminBadgeCreateSchema",
    description: "Create a profile badge",
}), async (req, res) => {
    const body = req.body;
    const icon = await (0, exports.resolveBadgeIcon)(body);
    if (!icon)
        throw new HTTPError_1.HTTPError("A badge needs an icon (icon or icon_data)", 400);
    const badge = await database_1.Badge.create({
        id: util_1.Snowflake.generate(),
        description: body.description.trim(),
        icon,
        link: body.link?.trim() || undefined,
    }).save();
    res.status(201).json((0, exports.serializeBadge)(badge, 0));
});
exports.default = router;
//# sourceMappingURL=index.js.map