"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readProxyTicket = exports.signProxyTicket = exports.ACTIVITY_ASSETS = void 0;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const mfa_1 = require("@spacebar/api/util/utility/mfa");
exports.ACTIVITY_ASSETS = node_path_1.default.join(__dirname, "..", "..", "..", "assets", "activities");
const PROXY_TICKET_TTL = 12 * 3600;
const signProxyTicket = (userId, applicationId, channelId) => (0, mfa_1.signTicket)({
    typ: "activity_proxy",
    uid: userId,
    app: applicationId,
    ...(channelId && { cid: channelId }),
}, PROXY_TICKET_TTL);
exports.signProxyTicket = signProxyTicket;
const readProxyTicket = (ticket, applicationId) => {
    const decoded = (0, mfa_1.readTicket)(ticket, "activity_proxy");
    return decoded?.app === applicationId ? decoded : null;
};
exports.readProxyTicket = readProxyTicket;
//# sourceMappingURL=common.js.map