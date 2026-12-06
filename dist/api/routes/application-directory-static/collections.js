"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (_req, res) => {
    const { applications } = await (0, Application_1.listDirectoryApplications)("", 0, 24);
    if (!applications.length)
        return res.json([]);
    res.json([
        {
            id: "1",
            type: 1,
            position: 0,
            platforms: 0,
            active_state: 1,
            flags: 0,
            title: "Apps on this instance",
            description: "",
            application_directory_collection_items: applications.map((application, position) => ({
                id: application.id,
                type: 1,
                position,
                flags: 0,
                image_hash: null,
                application,
            })),
        },
    ]);
});
exports.default = router;
//# sourceMappingURL=collections.js.map