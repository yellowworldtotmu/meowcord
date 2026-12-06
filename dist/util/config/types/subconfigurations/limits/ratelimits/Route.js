"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RouteRateLimit = void 0;
const Auth_1 = require("./Auth");
class RouteRateLimit {
    guild = {
        count: 5,
        GET: 50,
        window: 5,
    };
    guildCreate = {
        count: 10,
        window: 60 * 60,
    };
    webhook = {
        count: 10,
        window: 5,
    };
    channel = {
        count: 10,
        GET: 50,
        window: 5,
    };
    user = {
        count: 10,
        window: 10,
    };
    userProfile = {
        count: 5,
        window: 60,
    };
    invite = {
        count: 5,
        window: 10,
    };
    application = {
        count: 10,
        bot: 50,
        window: 10,
    };
    expression = {
        count: 20,
        window: 60,
    };
    interaction = {
        count: 10,
        window: 5,
    };
    oauth2 = {
        count: 5,
        window: 10,
    };
    report = {
        count: 5,
        window: 60,
    };
    readState = {
        count: 10,
        window: 10,
    };
    stream = {
        count: 10,
        window: 60,
    };
    connection = {
        count: 5,
        window: 60,
    };
    attachment = {
        count: 20,
        window: 10,
    };
    instanceInvite = {
        count: 10,
        GET: 60,
        window: 60,
    };
    auth = new Auth_1.AuthRateLimit();
}
exports.RouteRateLimit = RouteRateLimit;
//# sourceMappingURL=Route.js.map