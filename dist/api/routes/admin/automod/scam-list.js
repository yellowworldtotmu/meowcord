"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "The remote scam domain list: its address, how many domains it holds, when it was last fetched and the last error",
}), (req, res) => {
    res.json((0, util_1.scamListStatus)());
});
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    description: "Fetch the remote scam domain list now instead of waiting for the next scheduled refresh",
}), async (req, res) => {
    await (0, util_1.refreshScamList)();
    res.json((0, util_1.scamListStatus)());
});
exports.default = router;
//# sourceMappingURL=scam-list.js.map