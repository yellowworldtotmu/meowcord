"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseEmailClient = void 0;
class BaseEmailClient {
    async init() {
        return;
    }
    sendMail(email) {
        // noinspection JSUnusedLocalSymbols - parameter exists for public API reasons
        const _ = email;
        throw new Error("Method not implemented.");
    }
}
exports.BaseEmailClient = BaseEmailClient;
//# sourceMappingURL=IEmailClient.js.map