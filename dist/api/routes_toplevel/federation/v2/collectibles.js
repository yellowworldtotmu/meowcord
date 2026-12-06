"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:sku_id", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "A profile effect or avatar decoration of this instance's shop by canonical SKU, so other instances can show it and let this instance's users wear it there. Needs a signed request.",
}), (0, federationNetwork_1.federationHandler)(async (req) => {
    const parsed = (0, util_1.parseCanonicalId)(req.params.sku_id);
    const item = parsed?.instance === (0, federationNetwork_1.ownInstance)()
        ? ((await util_1.Collectibles.item(parsed.id, util_1.CollectibleItemType.PROFILE_EFFECT)) ?? (await util_1.Collectibles.item(parsed.id, util_1.CollectibleItemType.AVATAR_DECORATION)))
        : undefined;
    if (!parsed || !item)
        throw new util_1.FederationRequestError("unknown_sku", "Unknown profile effect or avatar decoration", 404);
    const product = await util_1.Collectibles.product(parsed.id);
    return { body: { name: product?.name ?? item.title ?? null, item } };
}));
exports.default = router;
//# sourceMappingURL=collectibles.js.map