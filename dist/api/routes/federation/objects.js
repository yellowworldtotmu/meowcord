"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const federationIds_1 = require("@spacebar/api/util/utility/federationIds");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
const listOf = (value) => String(value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 100);
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Canonical @id@instance ids for local ids, and local ids for canonical ids, at most 100 of each. A canonical id of an instance this one federates with gets a local id even when it wasn't known yet.",
    query: {
        ids: { type: "string", required: false, description: "Comma separated local ids" },
        canonical: { type: "string", required: false, description: "Comma separated canonical ids" },
    },
}), async (req, res) => {
    const ids = listOf(req.query.ids).filter((id) => util_1.SNOWFLAKE.test(id));
    const canonical = listOf(req.query.canonical).filter((id) => (0, util_1.parseCanonicalId)(id));
    const known = await (0, federationIds_1.localIds)(canonical, { create: false });
    const own = (0, federationNetwork_1.ownInstance)();
    const unknown = canonical.filter((id) => !known.has(id));
    const instanceOf = (id) => (0, federationMoves_1.resolveInstanceId)((0, util_1.parseCanonicalId)(id).instance);
    const allowed = (await Promise.all([...new Set(unknown.map(instanceOf))].map(async (instance) => (instance !== own && (await (0, federationNetwork_1.trustFor)(instance).catch(() => null)) ? instance : null)))).filter(Boolean);
    const created = await (0, federationIds_1.localIds)(unknown.filter((id) => allowed.includes(instanceOf(id))), {});
    res.json({ ...Object.fromEntries(await (0, federationIds_1.canonicalIds)(ids)), ...Object.fromEntries(known), ...Object.fromEntries(created) });
});
exports.default = router;
//# sourceMappingURL=objects.js.map