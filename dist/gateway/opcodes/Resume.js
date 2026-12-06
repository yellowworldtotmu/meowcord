"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onResume = onResume;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const Constants_1 = require("../util/Constants");
const PendingConnections_1 = require("../util/PendingConnections");
const LazyRequest_1 = require("./LazyRequest");
async function onResume({ d }) {
    if (this.user_id)
        return this.close(Constants_1.CLOSECODES.Already_authenticated);
    const { token, session_id, seq } = (d ?? {});
    const previous = session_id ? gateway_1.resumableSockets.get(session_id) : undefined;
    const invalidate = () => (0, gateway_1.Send)(this, { op: gateway_1.OPCODES.Invalid_Session, d: false });
    if (!token || !previous || previous.resumedBy || !previous.resumeBuffer)
        return invalidate();
    const tokenData = await (0, util_1.checkToken)(token).catch(() => undefined);
    if (this.readyState !== this.OPEN)
        return;
    if (tokenData?.user?.id !== previous.user_id)
        return invalidate();
    const authSessionId = previous.session?.session_id;
    const originalCredential = (value) => value?.replace(/^(?:Bot|Bearer) /, "");
    const sameAuthSession = tokenData.session ? tokenData.session.session_id === authSessionId : originalCredential(token) === originalCredential(previous.accessToken);
    if (!authSessionId || !sameAuthSession)
        return invalidate();
    const authSession = await database_1.Session.findOne({
        where: { session_id: authSessionId, user_id: previous.user_id },
        select: { session_id: true, status: true },
    });
    if (this.readyState !== this.OPEN)
        return;
    if (!authSession || previous.resumedBy || gateway_1.resumableSockets.get(session_id) !== previous)
        return invalidate();
    if ((seq ?? -1) < (0, gateway_1.droppedThrough)(previous.replayBuffer))
        return invalidate();
    gateway_1.resumableSockets.delete(session_id);
    clearTimeout(this.readyTimeout);
    (0, PendingConnections_1.settlePendingConnection)(this);
    clearTimeout(previous.resumeTimer);
    this.user_id = previous.user_id;
    this.session_id = previous.session_id;
    this.session = previous.session;
    this.accessToken = token;
    this.capabilities = previous.capabilities;
    this.intents = previous.intents;
    this.isBot = previous.isBot;
    this.large_threshold = previous.large_threshold;
    this.shard_id = previous.shard_id;
    this.shard_count = previous.shard_count;
    this.events = previous.events;
    this.member_events = previous.member_events;
    this.permissions = previous.permissions;
    this.member_lists = previous.member_lists;
    (0, LazyRequest_1.resubscribeMemberLists)(this);
    this.listen_options = previous.listen_options;
    this.listenerCleanup = previous.listenerCleanup;
    this.recentTransactions = previous.recentTransactions;
    this.sequence = previous.sequence;
    const seen = new Set();
    const missed = [...(previous.replayBuffer ?? []), ...previous.resumeBuffer].filter((x) => {
        if ((x.s ?? -1) <= (seq ?? -1) || seen.has(x.s))
            return false;
        seen.add(x.s);
        return true;
    });
    (0, gateway_1.releaseDispatchBuffers)(previous);
    previous.resumedBy = this;
    this.once("close", (code) => (0, gateway_1.holdForResume)(this, this.listenerCleanup, code));
    for (const payload of missed)
        await (0, gateway_1.Send)(this, payload);
    await (0, gateway_1.Send)(this, { op: gateway_1.OPCODES.Dispatch, t: "RESUMED", s: this.sequence++, d: {} });
    if (this.session) {
        this.session.last_seen = new Date();
        await database_1.Session.update({ session_id: this.session.session_id }, {
            last_seen: this.session.last_seen,
            status: this.session.status,
            activities: this.session.activities,
            client_status: this.session.client_status,
        });
        if (authSession.status === "offline" && this.session.status !== "offline")
            await (0, util_1.broadcastPresence)(this.user_id);
    }
    console.log(`[Gateway/${this.user_id}] RESUMED ${this.session_id} replaying ${missed.length} events from seq ${seq}`);
}
//# sourceMappingURL=Resume.js.map