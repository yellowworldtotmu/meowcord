"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sleep = sleep;
async function sleep(ms) {
    return new Promise((resolve) => void setTimeout(resolve, ms));
}
//# sourceMappingURL=Sleep.js.map