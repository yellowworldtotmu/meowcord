"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onHeartbeat = onHeartbeat;
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("../util");
async function onHeartbeat(data) {
    const nonce = typeof data.d === "object" && data.d !== null ? data.d.t : data.d;
    if (typeof nonce !== "number" || !Number.isFinite(nonce))
        return this.close(gateway_1.CLOSECODES.Decode_error);
    (0, gateway_1.setHeartbeat)(this);
    await (0, util_1.Send)(this, { op: util_1.VoiceOPCodes.HEARTBEAT_ACK, d: this.version >= 8 ? { t: nonce } : nonce });
}
//# sourceMappingURL=Heartbeat.js.map