"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { recent_avatars } = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, recent_avatars: true },
    });
    res.json({ avatars: recent_avatars ?? [] });
});
router.delete("/:avatar_id", (0, middlewares_1.route)({ responses: { 204: {} } }), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, recent_avatars: true },
    });
    await database_1.User.update({ id: req.user_id }, { recent_avatars: (user.recent_avatars ?? []).filter((x) => x.id !== req.params.avatar_id) });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map