"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onCallConnect = onCallConnect;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
async function onCallConnect({ d }) {
    const channelId = d?.channel_id;
    if (typeof channelId !== "string")
        return;
    if (!(await database_1.Recipient.exists({ where: { channel_id: channelId, user_id: this.user_id } })))
        return;
    const call = util_1.FederatedVoice.remoteCall(channelId) ?? (await database_1.PrivateCalls.createPayload(channelId));
    if (call)
        await (0, gateway_1.Send)(this, { op: gateway_1.OPCODES.Dispatch, t: "CALL_CREATE", d: call });
}
//# sourceMappingURL=CallConnect.js.map