"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
// https://docs.discord.food/resources/billing#example-payment-source
const example = {
    id: "1422548914485198869",
    type: 1,
    invalid: false,
    flags: 2,
    deleted_at: null,
    brand: "visa",
    last_4: "4242",
    expires_month: 9,
    expires_year: 2077,
    billing_address: {
        name: "John Doe",
        line_1: "123 Main Street",
        line_2: "Apt 4B",
        city: "San Francisco",
        state: "CA",
        country: "US",
        postal_code: "94105",
    },
    country: "US",
    payment_gateway: 1,
    payment_gateway_source_id: "pm_DwiVlGlYwe1qxLzy4QWChQeo",
    default: false,
};
router.get("/", (0, middlewares_1.route)({}), (req, res) => {
    // TODO: schema
    res.json([example]).status(200);
});
router.post("/", (0, middlewares_1.route)({}), (req, res) => {
    // TODO: schema
    res.json([example]).status(200);
});
router.get("/:payment_source_id", (0, middlewares_1.route)({}), (req, res) => {
    // TODO: schema
    res.json({
        ...example,
        id: req.route.payment_source_id,
    }).status(200);
});
router.patch("/:payment_source_id", (0, middlewares_1.route)({}), (req, res) => {
    // TODO: schema
    res.json({
        ...example,
        id: req.route.payment_source_id,
    }).status(200);
});
router.delete("/:payment_source_id", (0, middlewares_1.route)({}), (req, res) => {
    // TODO: schema
    res.status(204);
});
exports.default = router;
//# sourceMappingURL=payment-sources.js.map