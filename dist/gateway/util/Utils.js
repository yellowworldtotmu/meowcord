"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseStreamKey = parseStreamKey;
exports.generateStreamKey = generateStreamKey;
exports.clearCallStateOnStartup = clearCallStateOnStartup;
exports.cleanupOnStartup = cleanupOnStartup;
exports.expirePresences = expirePresences;
exports.startPresenceSweep = startPresenceSweep;
exports.stopPresenceSweep = stopPresenceSweep;
exports.handleOffloadedGatewayRequest = handleOffloadedGatewayRequest;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Constants_1 = require("./Constants");
const Send_1 = require("./Send");
const ProcessLifecycle_1 = require("../../util/util/ProcessLifecycle");
function parseStreamKey(streamKey) {
    const streamKeyArray = streamKey.split(":");
    const type = streamKeyArray.shift();
    if (type !== "guild" && type !== "call") {
        throw new Error(`Invalid stream key type: ${type}`);
    }
    if ((type === "guild" && streamKeyArray.length < 3) || (type === "call" && streamKeyArray.length < 2))
        throw new Error(`Invalid stream key: ${streamKey}`); // invalid stream key
    let guildId;
    if (type === "guild") {
        guildId = streamKeyArray.shift();
    }
    const channelId = streamKeyArray.shift();
    const userId = streamKeyArray.shift();
    if (!channelId || !userId) {
        throw new Error(`Invalid stream key: ${streamKey}`);
    }
    return { type, channelId, guildId, userId };
}
function generateStreamKey(type, guildId, channelId, userId) {
    const streamKey = `${type}${type === "guild" ? `:${guildId}` : ""}:${channelId}:${userId}`;
    return streamKey;
}
let callStateCleanup;
const HOSTED_HERE = `NOT (COALESCE("guild_id" IN (SELECT "id" FROM "guilds" WHERE "federated_instance" IS NOT NULL), false) OR COALESCE("guild_id" IS NULL AND "channel_id" IN (SELECT "id" FROM "channels" WHERE "federated_instance" IS NOT NULL), false))`;
function clearCallStateOnStartup() {
    callStateCleanup ??= (async () => {
        console.log("[Gateway] Clearing voice states, streams and calls left from the last run...");
        await Promise.all([
            database_1.VoiceState.createQueryBuilder().delete().where(HOSTED_HERE).execute(),
            database_1.Stream.createQueryBuilder().delete().execute(),
            database_1.StageInstances.clear(),
            database_1.PrivateCalls.endStaleCalls(),
        ]).then(() => console.log("[Gateway] Cleared voice states, streams and calls"), (e) => console.error("[Gateway] Error clearing voice states, streams and calls on startup:", e));
    })();
    return callStateCleanup;
}
// Temporary cleanup function until shutdown cleanup function is fixed.
// Currently when server is shut down the voice states are not cleared
// TODO: remove this when Server.stop() is fixed so that it waits for all websocket connections to run their
// respective Close event listener function for session cleanup
async function cleanupOnStartup() {
    // TODO: how is this different from clearing the table?
    //await VoiceState.update(
    //	{},
    //	{
    //		// @ts-expect-error channel_id is nullable
    //		channel_id: null,
    //		// @ts-expect-error guild_id is nullable
    //		guild_id: null,
    //		self_stream: false,
    //		self_video: false,
    //	},
    //);
    await clearCallStateOnStartup();
    if (presenceStopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
        return;
    const singleProcess = !process.env.EVENT_TRANSMISSION && !util_1.RabbitMQ.connection;
    console.log("[Gateway] Starting async presence expiry...");
    expirePresences(singleProcess)
        .then((count) => console.log(`[Gateway] Marked ${count} leftover sessions offline`))
        .catch((e) => console.error("[Gateway] Error cleaning expired presence states on startup:", e));
}
let presenceStopping = false;
let presenceExpiry;
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", stopPresenceSweep);
function expirePresences(all = false) {
    if (presenceStopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
        return Promise.resolve(0);
    if (presenceExpiry)
        return presenceExpiry;
    const work = expirePresencesOnce(all).finally(() => {
        presenceExpiry = undefined;
    });
    presenceExpiry = work;
    return work;
}
async function expirePresencesOnce(all) {
    const query = database_1.Session.createQueryBuilder().update().set({ status: "offline", activities: [], client_status: {} }).where("status != 'offline'");
    if (!all)
        query.andWhere("(last_seen IS NULL OR last_seen < :since)", {
            since: new Date(Date.now() - util_1.PRESENCE_STALE_AFTER_MS),
        });
    const { raw } = await query.returning(["user_id"]).execute();
    const userIds = [...new Set(raw.map((x) => String(x.user_id)))];
    if (all)
        return userIds.length;
    for (const userId of userIds) {
        await (0, util_1.emitSessionsReplace)(userId).catch((e) => console.error(`[Gateway] failed to replace sessions for ${userId}`, e));
        await (0, util_1.broadcastPresence)(userId).catch((e) => console.error(`[Gateway] failed to broadcast presence for ${userId}`, e));
    }
    return userIds.length;
}
let presenceSweep;
function startPresenceSweep() {
    if (presenceSweep || presenceStopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
        return;
    presenceSweep = setInterval(() => {
        void expirePresences().catch((e) => console.error("[Gateway] presence sweep failed", e));
    }, 15_000).unref();
}
async function stopPresenceSweep() {
    presenceStopping = true;
    clearInterval(presenceSweep);
    presenceSweep = undefined;
    await Promise.allSettled([presenceExpiry]);
}
async function handleOffloadedGatewayRequest(socket, url, body) {
    try {
        // TODO: async json object streaming
        const resp = await fetch(url, {
            body: JSON.stringify(body),
            method: "POST",
            headers: {
                Authorization: `Bearer ${socket.accessToken}`,
                // because the session may not have an id in the token!
                "X-Session-Id": socket.session_id,
                "Content-Type": "application/json",
            },
            signal: AbortSignal.timeout(15000),
        });
        if (!resp.ok) {
            const text = await resp.text();
            console.error(`[Gateway] Offloaded request to ${url} failed with status ${resp.status}: ${text}`);
            if (resp.status === 415 || resp.status === 400)
                console.log(typeof body, body);
            // throw new Error(`Offloaded request failed with status ${resp.status}: ${text}`);
            return false;
        }
        const data = (await resp.json()).toReversed();
        while (data.length > 0) {
            const event = data.pop();
            if (process.env.WS_VERBOSE)
                console.log(`[Gateway] Received offloaded event: ${JSON.stringify(event)}`);
            await (0, Send_1.Send)(socket, {
                op: Constants_1.OPCODES.Dispatch,
                s: socket.sequence++,
                t: event.event,
                d: event.data,
            });
        }
        return true;
    }
    catch (e) {
        console.error("Error while handling offloaded gateway request:", e);
        return false;
    }
}
//# sourceMappingURL=Utils.js.map