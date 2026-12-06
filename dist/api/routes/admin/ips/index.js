"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const index_1 = require("../users/index");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "IP addresses that accounts registered on or signed in from, with how many accounts used each, most accounts first. Session addresses disappear when the session ends; registration addresses stay.",
    query: {
        q: { type: "string", required: false, description: "The start of an address" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
    },
}), async (req, res) => {
    const prefix = (0, index_1.scalarQuery)(req.query.q, "q", "").trim();
    if (prefix.length > 64 || !/^[0-9a-fA-F.:]*$/.test(prefix))
        throw new HTTPError_1.HTTPError("q must be the start of an IP address", 400);
    const limit = Math.min(Math.max((0, index_1.paginationQuery)(req.query.limit, "limit", 50), 1), 100);
    const offset = (0, util_1.listOffset)(req.query.offset);
    res.set("Cache-Control", "no-store");
    res.json(await (0, util_1.listIps)({ prefix, limit, offset }));
});
exports.default = router;
//# sourceMappingURL=index.js.map