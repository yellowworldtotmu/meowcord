"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onHeartbeat = onHeartbeat;
const gateway_1 = require("@spacebar/gateway");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Heartbeat_1 = require("../util/Heartbeat");
const Send_1 = require("../util/Send");
const LastSeenInterval = 60_000;
async function onHeartbeat(data) {
    // TODO: validate payload
    (0, Heartbeat_1.setHeartbeat)(this);
    if (data.op === gateway_1.OPCODES.SetQoS) {
        this.qos = data.d.qos;
    }
    await (0, Send_1.Send)(this, { op: 11, d: {} });
    const now = Date.now();
    if (this.session && now - (this.lastSeenWrite ?? 0) >= LastSeenInterval) {
        const lapsed = now - (this.lastSeenWrite ?? this.session.last_seen?.getTime() ?? now) > util_1.PRESENCE_STALE_AFTER_MS;
        this.lastSeenWrite = now;
        const { status, activities, client_status } = this.session;
        database_1.Session.update({ session_id: this.session.session_id, user_id: this.user_id }, {
            last_seen: new Date(),
            ...(lapsed && { status, activities, client_status }),
        })
            .then(() => (lapsed && status !== "offline" ? (0, util_1.broadcastPresence)(this.user_id) : undefined))
            .catch((e) => console.error(`[Gateway/${this.user_id}] failed to record heartbeat`, e));
    }
}
//# sourceMappingURL=Heartbeat.js.map