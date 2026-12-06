"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamKey = exports.parseStreamKey = exports.scopeOf = exports.federatedVoiceEndpoint = void 0;
exports.applyRemoteVoiceState = applyRemoteVoiceState;
exports.applyVoiceServerUpdate = applyVoiceServerUpdate;
exports.hostVoiceState = hostVoiceState;
exports.hostVoiceStream = hostVoiceStream;
exports.applyRemoteStream = applyRemoteStream;
exports.applyRemoteCall = applyRemoteCall;
exports.hostVoiceUpgrade = hostVoiceUpgrade;
exports.homeVoiceUpgrade = homeVoiceUpgrade;
exports.startFederatedVoice = startFederatedVoice;
const tslib_1 = require("tslib");
const node_module_1 = require("node:module");
const node_path_1 = require("node:path");
const ws_1 = tslib_1.__importStar(require("ws"));
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("./federation");
const federationIds_1 = require("./federationIds");
const federationMirrors_1 = require("./federationMirrors");
const federationNetwork_1 = require("./federationNetwork");
const federationRelay_1 = require("./federationRelay");
const federationShadows_1 = require("./federationShadows");
const JOIN_GRACE = 60_000;
const IDENTIFY_TIMEOUT = 30_000;
const MAX_PENDING = 64;
const OPEN_CODES = (code) => code === 1000 || (code >= 3000 && code <= 4999);
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const voiceLock = (user_id) => `voice:${user_id}`;
const relayQueue = (user_id) => `voice-relay:${user_id}`;
const relaysInFlight = new Map();
const federatedVoiceEndpoint = () => {
    const url = (0, federation_1.instanceUrl)();
    return url ? `${new URL(url).host}${util_1.FEDERATED_VOICE_PATH}` : null;
};
exports.federatedVoiceEndpoint = federatedVoiceEndpoint;
const emitLocal = (event, data, target) => (0, util_1.emitEvent)({ event: event, data, ...target, origin: "federation" });
async function publicMember(user_id, guild_id) {
    const member = await database_1.Member.findOne({ where: { id: user_id, guild_id }, relations: { user: true, roles: true } });
    return member?.toPublicMember();
}
const PROFILE_SELECT = {
    id: true,
    username: true,
    global_name: true,
    avatar: true,
    avatar_decoration_data: true,
    collectibles: true,
    banner: true,
    accent_color: true,
    pronouns: true,
    bio: true,
    public_flags: true,
    avatar_corner_radius: true,
};
const scopeTarget = (scope) => (scope.guild_id ? { guild_id: scope.guild_id } : { channel_id: scope.dm });
const inScope = (row, scope) => !!row && (scope.guild_id ? row.guild_id === scope.guild_id : !row.guild_id && row.channel_id === scope.dm);
const scopeHost = (scope) => (scope.guild_id ? (0, federationMirrors_1.mirrorInstance)("guild", scope.guild_id) : (0, federationMirrors_1.mirrorInstance)("channel", scope.dm));
const scopeOf = (guild_id, channel_id) => guild_id ? { guild_id } : channel_id ? { dm: channel_id } : null;
exports.scopeOf = scopeOf;
const publicState = async (row, scope, extra = {}) => scope.guild_id
    ? { ...row.toPublicVoiceState(), guild_id: scope.guild_id, ...extra, member: await publicMember(row.user_id, scope.guild_id) }
    : { ...row.toPublicVoiceState(), guild_id: null, ...extra };
async function storeOwnState(user_id, session_id, scope, state) {
    const row = await database_1.VoiceState.findOne({ where: { user_id } });
    const channel_id = typeof state?.channel_id === "string" ? state.channel_id : null;
    if (!channel_id) {
        if (!row?.channel_id || !inScope(row, scope))
            return;
        const previous = row.channel_id;
        Object.assign(row, { channel_id: null, guild_id: null, self_stream: false, self_video: false, connected_at: null });
        await row.save();
        await emitLocal("VOICE_STATE_UPDATE", await publicState(row, scope, { channel_id: null }), scope.guild_id ? scopeTarget(scope) : { channel_id: previous });
        return previous;
    }
    const next = row ?? database_1.VoiceState.create({ user_id, deaf: false, mute: false, suppress: false, self_video: false, self_mute: false, self_deaf: false });
    Object.assign(next, {
        guild_id: scope.guild_id ?? null,
        channel_id,
        session_id,
        self_mute: !!state?.self_mute,
        self_deaf: !!state?.self_deaf,
        self_video: !!state?.self_video,
        self_stream: !!state?.self_stream,
        mute: !!state?.mute,
        deaf: !!state?.deaf,
        suppress: !!state?.suppress,
        connected_at: typeof state?.connected_at === "number" ? state.connected_at : Math.floor(Date.now() / 1000),
    });
    await next.save();
    await emitLocal("VOICE_STATE_UPDATE", await publicState(next, scope), scopeTarget(scope));
    return channel_id;
}
async function sendVoiceState(instance, user_id, session_id, scope, body) {
    await (0, federationMirrors_1.serialized)(relayQueue(user_id), async () => {
        const user = await database_1.User.findOneOrFail({ where: { id: user_id }, select: PROFILE_SELECT });
        const channel_id = body.channel_id ?? null;
        const request = {
            actor: `@${user_id}@${(0, federationNetwork_1.ownInstance)()}`,
            guild_id: scope.guild_id ? await (0, federationIds_1.canonicalOf)(scope.guild_id) : null,
            channel_id: channel_id ? await (0, federationIds_1.canonicalOf)(channel_id) : scope.dm ? await (0, federationIds_1.canonicalOf)(scope.dm) : null,
            leave: !channel_id,
            self_mute: !!body.self_mute,
            self_deaf: !!body.self_deaf,
            self_video: !!body.self_video,
            session: (0, util_1.hostVoiceSession)(session_id),
            profile: (0, federationShadows_1.profileOf)(user),
        };
        const relay = { overtaken: false };
        relaysInFlight.set(user_id, relay);
        const response = await (0, federationNetwork_1.signedFetch)(instance, "POST", `${util_1.HOST_VOICE_PATH}/state`, request).catch((error) => ({
            status: 502,
            body: { error: error.message },
        }));
        await (0, federationMirrors_1.serialized)(voiceLock(user_id), async () => {
            if (relaysInFlight.get(user_id) === relay)
                relaysInFlight.delete(user_id);
            if (response.status !== 200) {
                console.warn(`[Federation] ${instance} refused the voice state of ${user_id}: ${response.status} ${response.body?.error ?? ""}`);
                if (!channel_id)
                    await storeOwnState(user_id, session_id, scope, null);
                return;
            }
            if (relay.overtaken)
                return;
            const state = response.body?.voice_state ? (await (0, federationIds_1.fromWire)(response.body.voice_state, instance, federationShadows_1.upsertShadows)) : null;
            await storeOwnState(user_id, session_id, scope, channel_id ? state : null);
        });
    });
}
const sameScope = (left, right) => (left.guild_id ? left.guild_id === right.guild_id : left.dm === right.dm);
async function relayVoiceState(user_id, session_id, body) {
    if (!util_1.Config.get().federation.enabled)
        return false;
    const targetScope = (0, exports.scopeOf)(body.guild_id, body.guild_id ? null : body.channel_id);
    const target = targetScope ? await scopeHost(targetScope) : null;
    const current = await database_1.VoiceState.findOne({ where: { user_id }, select: { id: true, guild_id: true, channel_id: true, session_id: true } });
    const currentScope = current?.channel_id ? (0, exports.scopeOf)(current.guild_id, current.channel_id) : null;
    const currentHost = currentScope ? await scopeHost(currentScope) : null;
    if (!target && !currentHost)
        return false;
    if (current && currentHost && currentScope) {
        const staying = !!target && !!targetScope && !!body.channel_id && sameScope(targetScope, currentScope);
        if (!staying) {
            if (current.session_id !== session_id && !body.channel_id)
                return true;
            await sendVoiceState(currentHost, user_id, current.session_id, currentScope, { ...body, guild_id: currentScope.guild_id ?? null, channel_id: null });
            if (!body.channel_id)
                return true;
        }
    }
    if (!target || !targetScope)
        return false;
    if (!body.channel_id)
        return true;
    if (!currentHost && current?.channel_id)
        await util_1.FederatedVoice.apply(user_id, session_id, { guild_id: null, channel_id: null, self_mute: body.self_mute, self_deaf: body.self_deaf });
    await sendVoiceState(target, user_id, session_id, targetScope, body);
    return true;
}
async function applyRemoteVoiceState(data, scope, emit = true) {
    const user_id = typeof data.user_id === "string" && util_1.SNOWFLAKE.test(data.user_id) ? data.user_id : null;
    if (!user_id)
        return;
    const channel_id = typeof data.channel_id === "string" ? data.channel_id : null;
    if (scope.dm && channel_id && channel_id !== scope.dm)
        return;
    if (channel_id && !(await database_1.Channel.exists({ where: scope.guild_id ? { id: channel_id, guild_id: scope.guild_id } : { id: channel_id, guild_id: (0, typeorm_1.IsNull)() } })))
        return;
    const user = await database_1.User.findOne({ where: { id: user_id }, select: { id: true, federated_instance: true } });
    if (!user)
        return;
    await (0, federationMirrors_1.serialized)(voiceLock(user_id), async () => {
        const row = await database_1.VoiceState.findOne({ where: { user_id } });
        const own = !user.federated_instance;
        if (own && (!row || (0, util_1.hostVoiceSession)(row.session_id) !== data.session_id || (!channel_id && !inScope(row, scope))))
            return;
        if (!own && !channel_id && !inScope(row, scope))
            return;
        if (!own && row?.channel_id && !inScope(row, scope)) {
            const current = (0, exports.scopeOf)(row.guild_id, row.channel_id);
            if (!current || (await scopeHost(current)) !== (await scopeHost(scope)))
                return;
        }
        const previous = row?.channel_id ?? null;
        const next = row ?? database_1.VoiceState.create({ user_id, deaf: false, mute: false, suppress: false, self_video: false, self_mute: false, self_deaf: false });
        if (!own)
            next.session_id = String(data.session_id ?? "remote").slice(0, 64);
        Object.assign(next, {
            guild_id: channel_id ? (scope.guild_id ?? null) : null,
            channel_id,
            self_mute: !!data.self_mute,
            self_deaf: !!data.self_deaf,
            self_video: !!data.self_video,
            self_stream: !!data.self_stream,
            mute: !!data.mute,
            deaf: !!data.deaf,
            suppress: !!data.suppress,
            connected_at: channel_id ? (typeof data.connected_at === "number" ? data.connected_at : Math.floor(Date.now() / 1000)) : null,
        });
        await next.save();
        const relay = relaysInFlight.get(user_id);
        if (relay)
            relay.overtaken = true;
        if (!emit)
            return;
        if (scope.guild_id)
            return emitLocal("VOICE_STATE_UPDATE", { ...next.toPublicVoiceState(), guild_id: scope.guild_id, channel_id, member: isObject(data.member) ? data.member : await publicMember(user_id, scope.guild_id) }, { guild_id: scope.guild_id });
        await emitLocal("VOICE_STATE_UPDATE", { ...next.toPublicVoiceState(), guild_id: null, channel_id }, { channel_id: channel_id ?? previous ?? scope.dm });
    });
}
async function applyVoiceServerUpdate(data, scope, recipients) {
    const endpoint = (0, exports.federatedVoiceEndpoint)();
    if (!endpoint || typeof data.token !== "string" || data.token.length > 128)
        return;
    for (const user_id of recipients)
        await (0, federationMirrors_1.serialized)(voiceLock(user_id), async () => {
            const row = await database_1.VoiceState.findOne({ where: { user_id } });
            if (!row?.channel_id || !inScope(row, scope))
                return;
            row.token = data.token;
            await row.save();
            await emitLocal("VOICE_SERVER_UPDATE", scope.guild_id ? { token: row.token, guild_id: scope.guild_id, endpoint } : { token: row.token, guild_id: null, channel_id: scope.dm, endpoint }, { user_id });
        });
}
async function hostScope(body, shadow) {
    const own = (0, federationNetwork_1.ownInstance)();
    const guild = body.guild_id === null || body.guild_id === undefined ? null : (0, util_1.parseCanonicalId)(body.guild_id);
    if (body.guild_id && (!guild || guild.instance !== own))
        throw new util_1.FederationRequestError("unknown_guild", "Unknown server", 404);
    const channel = body.channel_id === null || body.channel_id === undefined ? null : (0, util_1.parseCanonicalId)(body.channel_id);
    if (body.channel_id && (!channel || channel.instance !== own))
        throw new util_1.FederationRequestError("unknown_channel", "Unknown channel", 404);
    if (guild) {
        await (0, federationRelay_1.assertGuildFederated)(guild.id, shadow);
        return { scope: { guild_id: guild.id }, channel: channel?.id ?? null };
    }
    if (!channel)
        throw new util_1.FederationRequestError("bad_request", "A voice state needs a server or a conversation", 400);
    const conversation = await database_1.Channel.findOne({ where: { id: channel.id }, select: { id: true, guild_id: true, federated_instance: true } });
    if (!conversation || conversation.guild_id || conversation.federated_instance)
        throw new util_1.FederationRequestError("unknown_channel", "Unknown channel", 404);
    if (!(await database_1.Recipient.exists({ where: { channel_id: channel.id, user_id: shadow } })))
        throw new util_1.FederationRequestError("not_federated", "The actor isn't in this conversation", 403);
    return { scope: { dm: channel.id }, channel: channel.id };
}
async function hostVoiceState(sender, body) {
    const actor = (0, util_1.parseCanonicalId)(body.actor);
    if (!actor || actor.instance !== sender)
        throw new util_1.FederationRequestError("bad_actor", "The actor must be a user of the sending instance", 403);
    if (await (0, federationShadows_1.actorBlocked)(body.actor))
        throw new util_1.FederationRequestError("blocked", "The actor is blocked on this instance", 403);
    if (!util_1.FederatedVoice.canApply)
        throw new util_1.FederationRequestError("not_configured", "This instance doesn't run voice in this process", 503);
    const session = typeof body.session === "string" && /^[a-f0-9]{32}$/.test(body.session) ? body.session : null;
    if (!session)
        throw new util_1.FederationRequestError("bad_request", "session must be 32 hex characters", 400);
    const shadow = await (0, federationShadows_1.ensureShadow)(body.actor, body.profile);
    const { scope, channel } = await hostScope(body, shadow);
    const joining = !!channel && body.leave !== true;
    const state = await util_1.FederatedVoice.apply(shadow, session, {
        guild_id: scope.guild_id ?? null,
        channel_id: joining ? channel : null,
        self_mute: !!body.self_mute,
        self_deaf: !!body.self_deaf,
        self_video: !!body.self_video,
    });
    if (joining && !state?.channel_id)
        throw new util_1.FederationRequestError("voice_refused", "The actor can't join that channel", 403);
    if (joining && channel) {
        const key = `${shadow}:${session}`;
        setTimeout(() => {
            if (util_1.FederatedVoice.connected.has(key))
                return;
            void database_1.VoiceState.exists({ where: { user_id: shadow, session_id: session, channel_id: channel } })
                .then((stale) => (stale ? util_1.FederatedVoice.apply(shadow, session, { guild_id: scope.guild_id ?? null, channel_id: null, self_mute: false, self_deaf: false }) : null))
                .catch((error) => console.warn("[Federation] Could not drop a voice state that never connected:", error.message));
        }, JOIN_GRACE).unref();
    }
    return { voice_state: state ? await (0, federationIds_1.toWire)(state) : null };
}
const parseStreamKey = (key) => {
    if (typeof key !== "string")
        return null;
    const [type, ...ids] = key.split(":");
    if (!ids.every((id) => util_1.SNOWFLAKE.test(id)))
        return null;
    if (type === "guild" && ids.length === 3)
        return { type, guild_id: ids[0], channel_id: ids[1], user_id: ids[2] };
    if (type === "call" && ids.length === 2)
        return { type, guild_id: null, channel_id: ids[0], user_id: ids[1] };
    return null;
};
exports.parseStreamKey = parseStreamKey;
const streamKey = (parts) => parts.type === "guild" ? `guild:${parts.guild_id}:${parts.channel_id}:${parts.user_id}` : `call:${parts.channel_id}:${parts.user_id}`;
exports.streamKey = streamKey;
const STREAM_OPERATIONS = new Set(["create", "watch", "delete", "paused"]);
const STREAM_TOKEN_TTL = 10 * 60_000;
const STREAM_TOKEN_LIMIT = 10_000;
const streamTokens = new Map();
async function relayStream(user_id, session_id, operation, body) {
    if (!util_1.Config.get().federation.enabled)
        return false;
    const guild_id = typeof body.guild_id === "string" && body.guild_id ? body.guild_id : null;
    const parts = operation === "create"
        ? typeof body.channel_id === "string"
            ? { type: guild_id ? "guild" : "call", guild_id, channel_id: body.channel_id, user_id }
            : null
        : (0, exports.parseStreamKey)(body.stream_key);
    const scope = parts && (0, exports.scopeOf)(parts.guild_id, parts.channel_id);
    const instance = scope ? await scopeHost(scope) : null;
    if (!parts || !instance)
        return false;
    const user = await database_1.User.findOneOrFail({ where: { id: user_id }, select: PROFILE_SELECT });
    const response = await (0, federationNetwork_1.signedFetch)(instance, "POST", `${util_1.HOST_VOICE_PATH}/stream`, {
        actor: `@${user_id}@${(0, federationNetwork_1.ownInstance)()}`,
        operation,
        session: (0, util_1.hostVoiceSession)(session_id),
        stream: await (0, federationIds_1.toWire)(parts),
        paused: body.paused === true,
        profile: (0, federationShadows_1.profileOf)(user),
    }).catch((error) => ({ status: 502, body: { error: error.message } }));
    if (response.status !== 200)
        console.warn(`[Federation] ${instance} refused stream ${operation} of ${user_id}: ${response.status} ${response.body?.error ?? ""}`);
    return true;
}
async function hostVoiceStream(sender, body) {
    const actor = (0, util_1.parseCanonicalId)(body.actor);
    if (!actor || actor.instance !== sender)
        throw new util_1.FederationRequestError("bad_actor", "The actor must be a user of the sending instance", 403);
    if (await (0, federationShadows_1.actorBlocked)(body.actor))
        throw new util_1.FederationRequestError("blocked", "The actor is blocked on this instance", 403);
    if (!util_1.FederatedVoice.canApply)
        throw new util_1.FederationRequestError("not_configured", "This instance doesn't run voice in this process", 503);
    const session = typeof body.session === "string" && /^[a-f0-9]{32}$/.test(body.session) ? body.session : null;
    const operation = STREAM_OPERATIONS.has(body.operation) ? body.operation : null;
    if (!session || !operation || !isObject(body.stream))
        throw new util_1.FederationRequestError("bad_request", "A stream request needs a session, an operation and a stream", 400);
    const shadow = await (0, federationShadows_1.ensureShadow)(body.actor, body.profile);
    const { scope, channel } = await hostScope({ guild_id: body.stream.guild_id ?? null, channel_id: body.stream.channel_id }, shadow);
    const owner = (await (0, federationIds_1.fromWire)({ user_id: body.stream.user_id }, sender));
    if (!channel || typeof owner.user_id !== "string" || !util_1.SNOWFLAKE.test(owner.user_id))
        throw new util_1.FederationRequestError("bad_request", "The stream names no channel or owner", 400);
    if (operation === "create" && owner.user_id !== shadow)
        throw new util_1.FederationRequestError("bad_actor", "A stream can only be started by its owner", 403);
    const parts = { type: scope.guild_id ? "guild" : "call", guild_id: scope.guild_id ?? null, channel_id: channel, user_id: owner.user_id };
    await util_1.FederatedVoice.applyStream(shadow, session, operation, operation === "create"
        ? { type: parts.type, channel_id: parts.channel_id, ...(parts.guild_id && { guild_id: parts.guild_id }) }
        : { stream_key: (0, exports.streamKey)(parts), ...(operation === "paused" && { paused: body.paused === true }) });
    return {};
}
async function applyRemoteStream(sender, event, data, recipients) {
    const wire = isObject(data.meowcord_stream) ? data.meowcord_stream : null;
    if (!wire || typeof wire.channel_id !== "string" || typeof wire.user_id !== "string")
        return;
    const scope = (0, exports.scopeOf)(typeof wire.guild_id === "string" ? wire.guild_id : null, wire.channel_id);
    if (!scope || (await scopeHost(scope)) !== sender)
        return;
    const payload = {
        ...data,
        stream_key: (0, exports.streamKey)({ type: scope.guild_id ? "guild" : "call", guild_id: scope.guild_id ?? null, channel_id: wire.channel_id, user_id: wire.user_id }),
    };
    delete payload.meowcord_stream;
    if (event === "STREAM_SERVER_UPDATE") {
        const endpoint = (0, exports.federatedVoiceEndpoint)();
        if (!endpoint || typeof data.token !== "string" || data.token.length > 128 || recipients.length !== 1)
            return;
        const now = Date.now();
        for (const [token, entry] of streamTokens)
            if (now - entry.at > STREAM_TOKEN_TTL || streamTokens.size >= STREAM_TOKEN_LIMIT)
                streamTokens.delete(token);
        streamTokens.set(data.token, { instance: sender, user_id: recipients[0], at: now });
        payload.endpoint = endpoint;
    }
    for (const user_id of recipients)
        await emitLocal(event, payload, { user_id });
}
const remoteCalls = new Map();
async function applyRemoteCall(sender, event, data, recipients) {
    const channel_id = typeof data.channel_id === "string" ? data.channel_id : null;
    if (!channel_id || (await (0, federationMirrors_1.mirrorInstance)("channel", channel_id)) !== sender)
        return;
    if (Array.isArray(data.voice_states))
        data.voice_states = data.voice_states.slice(0, util_1.REMOTE_LIST_LIMITS.voice_states);
    if (Array.isArray(data.ringing))
        data.ringing = data.ringing.slice(0, util_1.REMOTE_LIST_LIMITS.members);
    if (typeof data.region === "string")
        data.region = data.region.slice(0, 64);
    if (event === "CALL_DELETE")
        remoteCalls.delete(channel_id);
    else
        remoteCalls.set(channel_id, { ...(remoteCalls.get(channel_id) ?? { voice_states: [], embedded_activities: [] }), ...data });
    for (const state of Array.isArray(data.voice_states) ? data.voice_states : [])
        if (isObject(state))
            await applyRemoteVoiceState(state, { dm: channel_id });
    for (const user_id of recipients)
        await emitLocal(event, data, { user_id });
}
async function proxyTarget(op, d, server_id) {
    const user_id = op === 0 ? String(d.user_id) : undefined;
    const session_id = String(d.session_id);
    const token = String(d.token);
    const row = await database_1.VoiceState.findOne({
        where: [
            { guild_id: server_id, session_id, token, ...(user_id && { user_id }) },
            { guild_id: (0, typeorm_1.IsNull)(), channel_id: server_id, session_id, token, ...(user_id && { user_id }) },
        ],
        select: { id: true, user_id: true, guild_id: true, channel_id: true },
    });
    if (row) {
        const scope = (0, exports.scopeOf)(row.guild_id, row.channel_id);
        const instance = scope ? await scopeHost(scope) : null;
        return instance ? { instance, user_id: row.user_id } : null;
    }
    const stream = streamTokens.get(token);
    if (!stream || Date.now() - stream.at > STREAM_TOKEN_TTL || (user_id && stream.user_id !== user_id))
        return null;
    if ((0, util_1.parseCanonicalId)(await (0, federationIds_1.canonicalOf)(server_id))?.instance !== stream.instance)
        return null;
    return stream;
}
const reject = (socket, status, message) => {
    socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    socket.destroy();
};
function hostVoiceUpgrade(target) {
    return (request, socket, head) => {
        (0, federationNetwork_1.verifyUpgrade)(request).then((sender) => target.handleUpgrade(request, socket, head, {
            sender,
            incoming: (data) => (0, federationIds_1.fromWire)(data, sender),
            outgoing: (data) => (0, federationIds_1.toWire)(data),
        }), (error) => {
            const { status, body } = (0, federationNetwork_1.federationError)(error);
            console.warn(`[Federation] Refused a voice connection: ${body.error}`);
            reject(socket, status, "Refused");
        });
    };
}
const proxies = new ws_1.WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
let wsClient;
const tunnelledWebSocket = () => {
    if (wsClient)
        return wsClient;
    const load = (0, node_module_1.createRequire)(__filename);
    wsClient = load((0, node_path_1.join)((0, node_path_1.dirname)(load.resolve("ws/package.json")), "lib", "websocket.js"));
    return wsClient;
};
function homeVoiceUpgrade(request, socket, head) {
    if (!util_1.Config.get().federation.enabled)
        return reject(socket, 404, "Not Found");
    proxies.handleUpgrade(request, socket, head, (client) => proxyVoice(client, request));
}
function proxyVoice(client, request) {
    const version = Math.min(Math.max(Number(new URL(request.url ?? "/", "http://localhost").searchParams.get("v")) || 3, 3), 9);
    let upstream = null;
    let toHost = Promise.resolve();
    let toClient = Promise.resolve();
    let closed = false;
    const timeout = setTimeout(() => close(4003, "Not authenticated"), IDENTIFY_TIMEOUT);
    const close = (code, reason = "") => {
        if (closed)
            return;
        closed = true;
        clearTimeout(timeout);
        const sendable = OPEN_CODES(code) ? code : 4000;
        if (client.readyState === ws_1.default.OPEN || client.readyState === ws_1.default.CONNECTING)
            client.close(sendable, reason.slice(0, 120));
        if (upstream && (upstream.socket.readyState === ws_1.default.OPEN || upstream.socket.readyState === ws_1.default.CONNECTING)) {
            if (upstream.socket.readyState === ws_1.default.OPEN)
                upstream.socket.close(sendable, reason.slice(0, 120));
            else
                upstream.socket.terminate();
        }
    };
    const toUpstream = (message) => {
        if (!upstream)
            return;
        if (upstream.open)
            upstream.socket.send(message);
        else if (upstream.queue.length < MAX_PENDING)
            upstream.queue.push(message);
        else
            close(4008, "Too many messages before the voice server answered");
    };
    const connect = async (instance, first) => {
        if (!(await (0, federationNetwork_1.trustFor)(instance)))
            return close(4004, "This instance no longer federates with the server's instance");
        const base = (0, federationNetwork_1.instanceBaseUrl)(instance);
        if (!(await (0, util_1.isPublicUrl)(base)))
            return close(4004, "The server's instance has no public address");
        const path = `${util_1.HOST_VOICE_PATH}?v=${version}`;
        const url = new URL(path, base);
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
        const tunnel = await (0, util_1.publicTunnel)(url, AbortSignal.timeout(10_000)).catch((error) => error);
        if (tunnel instanceof Error) {
            console.warn(`[Federation] Could not reach the voice gateway of ${instance}:`, tunnel.message);
            return close(4000, "The server's voice gateway can't be reached");
        }
        if (closed)
            return tunnel?.destroy();
        const options = { headers: (0, federationNetwork_1.signedUpgradeHeaders)(instance, path), handshakeTimeout: 10_000, maxPayload: 1024 * 1024 };
        const socket = tunnel ? new (tunnelledWebSocket())(url.href, { ...options, createConnection: () => tunnel }) : new ws_1.default(url.href, options);
        upstream = { instance, socket, open: false, queue: [first] };
        const current = upstream;
        socket.on("open", () => {
            current.open = true;
            for (const message of current.queue.splice(0))
                socket.send(message);
        });
        socket.on("message", (raw, isBinary) => {
            toClient = toClient
                .then(() => fromHost(current.instance, raw, isBinary))
                .catch((error) => {
                console.warn("[Federation] Could not pass a voice message to the client:", error.message);
                close(4000, "Voice proxy error");
            });
        });
        socket.on("close", (code, reason) => close(code, reason.toString()));
        socket.on("error", (error) => {
            console.warn(`[Federation] Voice connection to ${instance} failed:`, error.message);
            close(4000, "The server's voice gateway can't be reached");
        });
    };
    const fromHost = async (instance, raw, isBinary) => {
        if (client.readyState !== ws_1.default.OPEN)
            return;
        if (isBinary)
            return client.send(raw);
        const message = JSON.parse(raw.toString());
        if (message.d !== undefined && message.op !== 6)
            message.d = await (0, federationIds_1.fromWire)(message.d, instance);
        if (message.op === 2 && isObject(message.d)) {
            const relay = typeof message.d.ip === "string" ? (0, util_1.turnCredentials)(message.d.ip) : null;
            if (!relay) {
                console.warn(`[Federation] No TURN relay for a call on ${instance}, so the call can't start without showing the user's address`);
                return close(4000, "This instance has no relay for calls on other instances");
            }
            message.d.meowcord_relay = relay;
        }
        client.send(JSON.stringify(message));
    };
    const fromClient = async (raw, isBinary) => {
        if (closed)
            return;
        if (isBinary) {
            if (!upstream)
                return close(4003, "Not authenticated");
            return toUpstream(raw);
        }
        const message = JSON.parse(raw.toString());
        if (!upstream) {
            if (message.op === 3)
                return;
            if ((message.op !== 0 && message.op !== 7) || !isObject(message.d))
                return close(4003, "Not authenticated");
            const d = message.d;
            const server_id = typeof d.server_id === "string" && util_1.SNOWFLAKE.test(d.server_id) ? d.server_id : null;
            if (!server_id || typeof d.session_id !== "string" || typeof d.token !== "string")
                return close(4004, "Authentication failed");
            const target = await proxyTarget(message.op, d, server_id);
            if (!target)
                return close(4004, "Authentication failed");
            clearTimeout(timeout);
            const rewritten = { ...d, user_id: message.op === 0 ? target.user_id : undefined, session_id: (0, util_1.hostVoiceSession)(d.session_id) };
            return connect(target.instance, JSON.stringify({ ...message, d: await (0, federationIds_1.toWire)(rewritten) }));
        }
        if (message.d !== undefined && message.op !== 1 && message.op !== 3)
            message.d = (await (0, federationIds_1.toWire)(message.d));
        toUpstream(JSON.stringify(message));
    };
    client.on("message", (raw, isBinary) => {
        toHost = toHost
            .then(() => fromClient(raw, isBinary))
            .catch((error) => {
            console.warn("[Federation] Could not pass a voice message to the server's instance:", error.message);
            close(4000, "Voice proxy error");
        });
    });
    client.on("close", (code) => close(OPEN_CODES(code) ? code : 4000));
    client.on("error", () => close(4000));
}
function startFederatedVoice() {
    util_1.FederatedVoice.setRelay(async (user_id, session_id, body) => {
        try {
            return await relayVoiceState(user_id, session_id, body);
        }
        catch (error) {
            console.error("[Federation] Could not relay a voice state:", error);
            return true;
        }
    });
    util_1.FederatedVoice.setStreamRelay(async (user_id, session_id, operation, body) => {
        try {
            return await relayStream(user_id, session_id, operation, body);
        }
        catch (error) {
            console.error("[Federation] Could not relay a stream:", error);
            return true;
        }
    });
    util_1.FederatedVoice.setRemoteCalls((channel_id) => remoteCalls.get(channel_id) ?? null);
}
//# sourceMappingURL=federationVoice.js.map