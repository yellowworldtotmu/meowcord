"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.describeStanding = describeStanding;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const PERMANENT = util_1.PERMANENT_VIOLATION_EXPIRY;
async function describeStanding(user_id) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, disabled: true, account_standing: true, suspended_until: true },
    });
    const violations = await (0, util_1.getUserViolations)(user_id);
    const issuers = await database_1.User.find({
        where: {
            id: (0, typeorm_1.In)([...new Set(violations.map((v) => v.issued_by).filter((id) => !!id))]),
        },
        select: { id: true, username: true, global_name: true },
    });
    return {
        standing: {
            state: (0, util_1.accountStanding)(user, violations),
            override: user.account_standing ?? null,
            automatic: (0, util_1.automaticAccountStanding)(user, violations),
        },
        violations: violations.map((v) => {
            const issuer = issuers.find((u) => u.id === v.issued_by);
            return {
                id: v.id,
                classification_type: v.classification_type,
                description: v.description,
                actions: v.actions,
                created_at: v.created_at,
                expires_at: v.expires_at,
                permanent: v.expires_at >= PERMANENT,
                active: (0, util_1.isActiveViolation)(v),
                appeal_status: v.appeal_status ?? null,
                appealed_at: v.appealed_at ?? null,
                appeal_signal: v.appeal_signal ?? null,
                appeal_user_input: v.appeal_user_input ?? null,
                appeal_resolved_by: v.appeal_resolved_by ?? null,
                issued_by: issuer ? { id: issuer.id, username: issuer.username, global_name: issuer.global_name ?? null } : v.issued_by ? { id: v.issued_by } : null,
            };
        }),
    };
}
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "A user's account standing and violations",
}), async (req, res) => {
    await (0, util_1.assertCanViewUser)(req, req.params.user_id);
    res.json(await describeStanding(req.params.user_id));
});
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminViolationCreateSchema",
    description: "Add a violation to a user's account standing",
}), async (req, res) => {
    const body = req.body;
    const user_id = req.params.user_id;
    (0, federatedAdmin_1.assertShadowUserEditable)(await database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, federated_instance: true } }), ["account standing"]);
    await (0, util_1.assertCanActOnUser)(req, user_id);
    await (0, util_1.issueViolation)(user_id, body, req.user_id);
    res.status(201).json(await describeStanding(user_id));
});
exports.default = router;
//# sourceMappingURL=index.js.map