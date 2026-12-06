"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requiredAction = void 0;
exports.emitRequiredAction = emitRequiredAction;
const database_1 = require("@spacebar/database");
const Config_1 = require("./Config");
const Event_1 = require("./ipc/Event");
const requiredAction = (user) => (Config_1.Config.get().login.requireVerification && !user.bot && !user.verified ? "REQUIRE_VERIFIED_EMAIL" : null);
exports.requiredAction = requiredAction;
async function emitRequiredAction(user_id) {
    const user = await database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, bot: true, verified: true } });
    await (0, Event_1.emitEvent)({
        event: "USER_REQUIRED_ACTION_UPDATE",
        user_id,
        data: { required_action: (0, exports.requiredAction)(user) },
    });
}
//# sourceMappingURL=RequiredAction.js.map