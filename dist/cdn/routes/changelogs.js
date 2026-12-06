"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/config_:platform.json", (req, res) => {
    res.set("Cache-Control", "public, max-age=3600").json({});
});
exports.default = router;
//# sourceMappingURL=changelogs.js.map