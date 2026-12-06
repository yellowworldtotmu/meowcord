"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAppBotUser = createAppBotUser;
const entities_1 = require("../../database/entities");
async function createAppBotUser(app, req) {
    const user = await entities_1.User.register({
        username: app.name,
        password: undefined,
        id: app.id,
        req,
        bot: true,
    });
    user.id = app.id;
    user.premium_since = new Date();
    user.bot = true;
    await user.save();
    // flags is NaN here?
    app.assign({ bot: user, flags: app.flags || 0 });
    await app.save();
    return user;
}
//# sourceMappingURL=Application.js.map