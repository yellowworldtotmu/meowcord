"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const activities_1 = require("@spacebar/api/activities");
const ActivityHost_1 = require("@spacebar/api/activities/ActivityHost");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: { 200: {}, 403: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const activity = await (0, activities_1.ownedEmbeddedActivity)(req.params.application_id, req.user_id);
    res.json({ url_map: activity.url_mappings });
});
const replace = async (req, res) => {
    const body = req.body;
    const activity = await (0, activities_1.ownedEmbeddedActivity)(req.params.application_id, req.user_id);
    const url_map = [];
    const prefixes = new Set();
    for (const [index, mapping] of body.url_map.entries()) {
        const prefix = mapping.prefix.trim() === "/" ? "/" : mapping.prefix.trim().replace(/\/+$/, "");
        const target = mapping.target
            .trim()
            .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
            .replace(/\/+$/, "");
        if (!/^\/[^\s?#]*$/.test(prefix))
            throw (0, util_1.FieldErrors)({
                [`url_map.${index}.prefix`]: {
                    code: "URL_TYPE_INVALID_URL",
                    message: "Prefixes start with / and can't contain spaces, ? or #.",
                },
            });
        if (prefixes.has(prefix))
            throw (0, util_1.FieldErrors)({
                [`url_map.${index}.prefix`]: {
                    code: "DUPLICATE_PREFIX",
                    message: "Each prefix can only be mapped once.",
                },
            });
        if (!target || /[\s?#]/.test(target) || !URL.canParse(`https://${target}`))
            throw (0, util_1.FieldErrors)({
                [`url_map.${index}.target`]: {
                    code: "URL_TYPE_INVALID_URL",
                    message: "Enter a domain, optionally with a path, like example.com/app.",
                },
            });
        if (!(await (0, util_1.isPublicUrl)(`https://${target}`)))
            throw (0, util_1.FieldErrors)({
                [`url_map.${index}.target`]: {
                    code: "URL_TYPE_INVALID_URL",
                    message: "This target doesn't resolve to a public address.",
                },
            });
        prefixes.add(prefix);
        url_map.push({ prefix, target });
    }
    await database_1.EmbeddedActivity.update({ application_id: activity.application_id }, { url_mappings: url_map });
    (0, ActivityHost_1.forgetActivityLookup)(activity.application_id);
    res.json({ url_map });
};
for (const method of ["put", "patch"])
    router[method]("/", (0, middlewares_1.route)({
        requestBody: "ApplicationProxyConfigSchema",
        responses: {
            200: {},
            400: { body: "APIErrorResponse" },
            403: { body: "APIErrorResponse" },
            404: { body: "APIErrorResponse" },
        },
    }), replace);
exports.default = router;
//# sourceMappingURL=proxy-config.js.map