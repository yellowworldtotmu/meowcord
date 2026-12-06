"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    const origin = (0, util_2.requestOrigin)(req);
    const target = typeof req.query.url === "string" && URL.canParse(req.query.url) ? new URL(req.query.url) : null;
    if (!target || ![new URL(origin).host, req.get("host")].includes(target.host))
        return res.status(404).json({ message: "Unknown URL" });
    const code = (0, util_1.inviteCodeFromPath)(target.pathname);
    const page = (code ? await (0, util_1.invitePage)(code) : null) ?? (0, util_2.instancePage)();
    const thumbnail = page.image ? { url: page.image, size: page.imageSize } : { url: (0, util_2.appIconUrl)(512), size: 512 };
    res.set("Cache-Control", "public, max-age=300").json({
        version: "1.0",
        type: "link",
        title: page.title,
        provider_name: (0, util_2.instanceName)(),
        provider_url: `${origin}/`,
        thumbnail_url: new URL(thumbnail.url, origin).href,
        ...(thumbnail.size ? { thumbnail_width: thumbnail.size, thumbnail_height: thumbnail.size } : {}),
    });
});
exports.default = router;
//# sourceMappingURL=oembed.js.map