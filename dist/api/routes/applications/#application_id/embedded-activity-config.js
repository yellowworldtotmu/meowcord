"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const activities_1 = require("@spacebar/api/activities");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const PLATFORMS = ["web", "android", "ios"];
router.get("/", (0, middlewares_1.route)({
    responses: { 200: {}, 403: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    res.json((0, Application_1.activityConfig)(await (0, activities_1.ownedEmbeddedActivity)(req.params.application_id, req.user_id)));
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "EmbeddedActivityConfigModifySchema",
    responses: {
        200: {},
        400: { body: "APIErrorResponse" },
        403: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const body = req.body;
    const activity = await (0, activities_1.ownedEmbeddedActivity)(req.params.application_id, req.user_id);
    const config = { ...activity.config };
    if (body.supported_platforms !== undefined) {
        const platforms = [...new Set(body.supported_platforms ?? ["web"])];
        if (!platforms.length || platforms.some((platform) => !PLATFORMS.includes(platform)))
            throw (0, util_1.FieldErrors)({
                supported_platforms: {
                    code: "BASE_TYPE_CHOICES",
                    message: `Pick from ${PLATFORMS.join(", ")}.`,
                },
            });
        config.supported_platforms = platforms;
    }
    for (const key of ["default_orientation_lock_state", "tablet_default_orientation_lock_state"]) {
        if (body[key] === undefined)
            continue;
        if (![1, 2, 3].includes(body[key]))
            throw (0, util_1.FieldErrors)({
                [key]: {
                    code: "BASE_TYPE_CHOICES",
                    message: "Pick 1 (unlocked), 2 (portrait) or 3 (landscape).",
                },
            });
        config[key] = body[key];
    }
    if (body.requires_age_gate !== undefined)
        config.requires_age_gate = body.requires_age_gate;
    if (body.activity_preview_video_asset_id !== undefined)
        config.activity_preview_video_asset_id = body.activity_preview_video_asset_id;
    activity.config = config;
    await activity.save();
    res.json((0, Application_1.activityConfig)(activity));
});
exports.default = router;
//# sourceMappingURL=embedded-activity-config.js.map