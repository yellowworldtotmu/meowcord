"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelPendingPresence = cancelPendingPresence;
exports.onPresenceUpdate = onPresenceUpdate;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const instanceOf_1 = require("./instanceOf");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const SettableStatuses = ["online", "idle", "dnd", "invisible"];
const PresenceWindow = 20_000;
const PresenceLimit = 5;
const pendingPresences = new Set();
const activePresences = new Set();
let stopping = false;
const shutdownRequested = () => stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested;
function cancelPendingPresence(socket) {
    clearTimeout(socket.presenceTimer);
    socket.presenceTimer = undefined;
    pendingPresences.delete(socket);
}
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    stopping = true;
    for (const socket of pendingPresences)
        cancelPendingPresence(socket);
    await Promise.allSettled(activePresences);
});
async function onPresenceUpdate({ d }) {
    if (shutdownRequested())
        return;
    instanceOf_1.check.call(this, schemas_1.ActivitySchema, d);
    const presence = d;
    if (!this.session)
        return;
    const previous = JSON.stringify([this.session.status, this.session.activities, this.session.client_status]);
    if (SettableStatuses.includes(presence.status))
        this.session.status = presence.status;
    this.session.activities = (0, util_1.sanitizeActivities)(presence.activities, this.session.activities);
    const platform = this.session.client_info?.platform ?? "web";
    this.session.client_status = this.session.status === "invisible" ? {} : { [platform]: this.session.status };
    this.session.last_seen = new Date();
    if (previous === JSON.stringify([this.session.status, this.session.activities, this.session.client_status]))
        return;
    const now = Date.now();
    this.presenceHistory = (this.presenceHistory ?? []).filter((time) => now - time < PresenceWindow);
    if (this.presenceHistory.length >= PresenceLimit) {
        this.presenceTimer ??= setTimeout(() => {
            cancelPendingPresence(this);
            if (shutdownRequested() || this.readyState !== this.OPEN)
                return;
            this.presenceHistory = [...(this.presenceHistory ?? []), Date.now()];
            savePresence.call(this).catch((e) => console.error(`[Gateway/${this.user_id}] failed to save throttled presence`, e));
        }, PresenceWindow - (now - this.presenceHistory[0])).unref();
        pendingPresences.add(this);
        return;
    }
    cancelPendingPresence(this);
    this.presenceHistory.push(now);
    await savePresence.call(this);
}
function savePresence() {
    if (shutdownRequested() || !this.session)
        return Promise.resolve();
    const work = savePresenceOnce.call(this).finally(() => activePresences.delete(work));
    activePresences.add(work);
    return work;
}
async function savePresenceOnce() {
    if (!this.session)
        return;
    await database_1.Session.update({ session_id: this.session.session_id }, {
        status: this.session.status,
        activities: this.session.activities,
        client_status: this.session.client_status,
        last_seen: this.session.last_seen,
    });
    await (0, util_1.broadcastPresence)(this.user_id);
    // Your own sessions list is how your client learns the status of each of your devices (the platform indicators on
    // your own profile read it), and it only changes when the server sends it again.
    await (0, util_1.emitSessionsReplace)(this.user_id);
}
//# sourceMappingURL=PresenceUpdate.js.map