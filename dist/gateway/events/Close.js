"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Close = Close;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/gateway/util");
const util_2 = require("@spacebar/util");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const Connection_1 = require("./Connection");
const PresenceUpdate_1 = require("../opcodes/PresenceUpdate");
const pendingOffline = new Map();
const activeOffline = new Set();
let stopping = false;
const trackOffline = (cleanup) => {
    const work = Promise.resolve()
        .then(cleanup)
        .finally(() => activeOffline.delete(work));
    activeOffline.add(work);
    return work;
};
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    stopping = true;
    for (const [timer, cleanup] of pendingOffline) {
        clearTimeout(timer);
        pendingOffline.delete(timer);
        trackOffline(cleanup);
    }
    await Promise.allSettled(activeOffline);
});
async function Close(code, reason) {
    console.log("[WebSocket] closed", code, reason.toString());
    if (this.heartbeatTimeout)
        clearTimeout(this.heartbeatTimeout);
    if (this.readyTimeout)
        clearTimeout(this.readyTimeout);
    (0, PresenceUpdate_1.cancelPendingPresence)(this);
    this.deflate?.close();
    this.inflate?.close();
    this.zstdEncoder?.destroy();
    this.removeAllListeners();
    if (!this.listenerCleanup)
        (0, util_1.releaseDispatchBuffers)(this);
    if (this.session) {
        const authSessionId = this.session?.session_id;
        const closedAt = Date.now();
        const markOffline = async () => {
            try {
                if (!authSessionId || !this.user_id)
                    return;
                const s = await database_1.Session.findOne({
                    where: { user_id: this.user_id, session_id: authSessionId },
                });
                if (!s ||
                    (s.last_seen?.getTime() ?? 0) > closedAt ||
                    Connection_1.openConnections.some((x) => x !== this && x.session?.session_id === authSessionId && x.user_id === this.user_id))
                    return;
                await database_1.Session.update({ user_id: this.user_id, session_id: authSessionId }, { status: "offline", activities: [], client_status: {} });
                await (0, util_2.emitSessionsReplace)(this.user_id);
                await (0, util_2.broadcastPresence)(this.user_id);
            }
            catch (e) {
                console.error("[WebSocket] Close session cleanup failed", code, e);
            }
        };
        if (stopping || ProcessLifecycle_1.ProcessLifecycle.state === "stopping" || ProcessLifecycle_1.ProcessLifecycle.state === "stopped")
            await trackOffline(markOffline);
        else {
            const timer = setTimeout(() => {
                pendingOffline.delete(timer);
                return trackOffline(markOffline);
            }, (0, util_1.isFinalClose)(code) ? 0 : 10_000).unref();
            pendingOffline.set(timer, markOffline);
        }
        if (!this.user_id)
            console.error("No user id in websocket???", this);
        const voiceState = await database_1.VoiceState.findOne({
            where: { user_id: this.user_id },
        });
        // clear the voice state for this session if user was in voice channel
        const leftRemoteCall = voiceState?.session_id === this.session_id &&
            !!voiceState.channel_id &&
            (await util_2.FederatedVoice.relay(this.user_id, this.session_id, { guild_id: null, channel_id: null, self_mute: false, self_deaf: false }).catch((error) => {
                console.error("[Gateway] Could not leave a call on another instance:", error);
                return false;
            }));
        if (voiceState && voiceState.session_id === this.session_id && voiceState.channel_id && !leftRemoteCall) {
            const prevGuildId = voiceState.guild_id;
            const prevChannelId = voiceState.channel_id;
            const prevConnectedAt = voiceState.connected_at;
            // @ts-expect-error channel_id is nullable
            voiceState.channel_id = null;
            // @ts-expect-error guild_id is nullable
            voiceState.guild_id = null;
            voiceState.self_stream = false;
            voiceState.self_video = false;
            voiceState.connected_at = null;
            await voiceState.save();
            const member = prevGuildId
                ? await database_1.Member.findOne({
                    where: { id: voiceState.user_id, guild_id: prevGuildId },
                    relations: { user: true, roles: true },
                })
                : null;
            await (0, util_2.emitEvent)({
                event: "VOICE_STATE_UPDATE",
                data: {
                    ...voiceState.toPublicVoiceState(),
                    guild_id: prevGuildId ?? null,
                    member: member?.toPublicMember(),
                },
                guild_id: prevGuildId ?? undefined,
                channel_id: prevGuildId ? undefined : prevChannelId,
            });
            await database_1.VoiceChannels.occupancyChanged(prevGuildId, prevChannelId, this.user_id, false, prevConnectedAt);
        }
    }
}
//# sourceMappingURL=Close.js.map