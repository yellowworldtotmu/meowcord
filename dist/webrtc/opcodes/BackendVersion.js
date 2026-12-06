"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onBackendVersion = onBackendVersion;
const util_1 = require("../util");
async function onBackendVersion(_) {
    await (0, util_1.Send)(this, {
        op: util_1.VoiceOPCodes.VOICE_BACKEND_VERSION,
        d: { voice: "0.8.43", rtc_worker: "0.3.26" },
    });
}
//# sourceMappingURL=BackendVersion.js.map