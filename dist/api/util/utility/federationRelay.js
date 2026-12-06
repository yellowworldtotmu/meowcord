"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.relayToHost = void 0;
exports.assertGuildFederated = assertGuildFederated;
exports.loopback = loopback;
exports.executeRelay = executeRelay;
exports.mutualFriendIds = mutualFriendIds;
exports.remoteMutualFriends = remoteMutualFriends;
exports.mergeRemoteProfile = mergeRemoteProfile;
exports.plaintextToPrivateMirror = plaintextToPrivateMirror;
exports.homeRelay = homeRelay;
const tslib_1 = require("tslib");
const multer_1 = tslib_1.__importDefault(require("multer"));
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const instanceAutomod_1 = require("./instanceAutomod");
const quarantine_1 = require("./quarantine");
const federationIds_1 = require("./federationIds");
const federationMirrors_1 = require("./federationMirrors");
const federationMedia_1 = require("./federationMedia");
const federationNetwork_1 = require("./federationNetwork");
const federationShadows_1 = require("./federationShadows");
const remoteBadges_1 = require("./remoteBadges");
const federationAuthorship_1 = require("./federationAuthorship");
const LOOPBACK_TIMEOUT = 15_000;
const MAX_FILES_BYTES = 25 * 1024 * 1024;
const PASSED_HEADERS = ["retry-after", "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset", "x-ratelimit-reset-after", "x-ratelimit-bucket", "x-ratelimit-scope"];
const notFederated = (message = "This isn't available to other instances") => new util_1.FederationRequestError("not_federated", message, 403);
const segmentsOf = (path) => path.split("?")[0].split("/").filter(Boolean);
const mapSegment = (segment, map) => {
    const emoji = /^([^:]+):(.+)$/.exec(segment);
    if (emoji && (util_1.SNOWFLAKE.test(emoji[2]) || emoji[2].startsWith("@"))) {
        const mapped = map(emoji[2]);
        return mapped ? `${emoji[1]}:${mapped}` : null;
    }
    if (util_1.SNOWFLAKE.test(segment) || (0, util_1.parseCanonicalId)(segment))
        return map(segment) ?? null;
    return segment;
};
async function wirePath(path) {
    const ids = new Set();
    (0, util_1.translatePath)(path, (segment) => {
        const emoji = /^([^:]+):(\d{15,20})$/.exec(segment);
        if (emoji)
            ids.add(emoji[2]);
        else if (util_1.SNOWFLAKE.test(segment))
            ids.add(segment);
        return segment;
    });
    const map = await (0, federationIds_1.canonicalIds)(ids);
    return (0, util_1.translatePath)(path, (segment) => mapSegment(segment, (id) => map.get(id)));
}
async function localPath(path) {
    const ids = new Set();
    (0, util_1.translatePath)(path, (segment) => {
        const emoji = /^([^:]+):(@.+)$/.exec(segment);
        if (emoji && (0, util_1.parseCanonicalId)(emoji[2]))
            ids.add(emoji[2]);
        else if ((0, util_1.parseCanonicalId)(segment))
            ids.add(segment);
        return segment;
    });
    const map = await (0, federationIds_1.localIds)(ids, { create: false });
    try {
        return (0, util_1.translatePath)(path, (segment) => {
            if (util_1.SNOWFLAKE.test(segment))
                return null;
            return mapSegment(segment, (id) => map.get(id));
        });
    }
    catch {
        throw new util_1.FederationRequestError("unknown_object", "The path references an object this instance doesn't know", 404);
    }
}
async function assertGuildFederated(guild_id, shadow, requireMember = true) {
    if (!guild_id)
        throw notFederated();
    const guild = await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, global_discovery: true, federated_instance: true } });
    if (!guild || guild.federated_instance || !guild.global_discovery)
        throw notFederated("This server doesn't take members from other instances");
    if (requireMember && !(await database_1.Member.exists({ where: { id: shadow, guild_id } })))
        throw notFederated("The actor isn't a member of this server");
}
async function assertChannelFederated(channel_id, shadow) {
    if (!channel_id)
        throw notFederated();
    const channel = await database_1.Channel.findOne({ where: { id: channel_id }, select: { id: true, guild_id: true, federated_instance: true } });
    if (!channel || channel.federated_instance)
        throw notFederated();
    if (channel.guild_id)
        return assertGuildFederated(channel.guild_id, shadow);
    if (!(await database_1.Recipient.exists({ where: { channel_id, user_id: shadow } })))
        throw notFederated("The actor isn't in this conversation");
}
async function assertRelayAllowed(method, path, shadow, body) {
    const segments = segmentsOf(path);
    switch (segments[0]) {
        case "guilds":
            return assertGuildFederated(segments[1], shadow);
        case "channels":
            return assertChannelFederated(segments[1], shadow);
        case "invites":
            if (method !== "GET" || segments.length !== 2)
                throw notFederated();
            return;
        case "users": {
            if (segments[1] === "@me") {
                if (method === "DELETE" && segments[2] === "guilds" && segments.length === 4) {
                    const guild = await database_1.Guild.findOne({ where: { id: segments[3] }, select: { id: true, federated_instance: true } });
                    if (!guild || guild.federated_instance)
                        throw notFederated();
                    return;
                }
                throw notFederated();
            }
            if (method !== "GET" || segments.length > 3 || (segments[2] && segments[2] !== "profile"))
                throw notFederated();
            const user = await database_1.User.findOne({ where: { id: segments[1] }, select: { id: true, federated_instance: true, deleted: true } });
            if (!user || user.federated_instance || user.deleted)
                throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
            return;
        }
        case "reporting": {
            if (method !== "POST" || segments.length !== 2)
                throw notFederated();
            const report = (body && typeof body === "object" ? body : {});
            if (typeof report.channel_id === "string")
                return assertChannelFederated(report.channel_id, shadow);
            if (typeof report.guild_id === "string")
                return assertGuildFederated(report.guild_id, shadow);
            if (typeof report.user_id === "string" || typeof report.reported_user_id === "string")
                return;
            throw notFederated();
        }
        default:
            throw notFederated();
    }
}
const loopbackPort = (req) => req.socket.localPort ?? Number(process.env.PORT ?? 3001);
async function loopback(port, user_id, method, path, body, files, extraHeaders = {}) {
    const headers = {
        ...extraHeaders,
        authorization: (0, util_1.generateFederationToken)(user_id),
        "x-meowcord-relay": (0, util_1.federationRelaySecret)(),
        accept: "application/json",
    };
    let payload;
    if (files?.length) {
        const form = new FormData();
        form.append("payload_json", JSON.stringify(body ?? {}));
        for (const [index, file] of files.entries())
            form.append(file.field || `files[${index}]`, new Blob([Buffer.from(file.data, "base64")], { type: file.content_type || "application/octet-stream" }), file.filename || "file");
        payload = form;
    }
    else if (body !== undefined && body !== null && method !== "GET") {
        payload = JSON.stringify(body);
        headers["content-type"] = "application/json";
    }
    const response = await fetch(`http://127.0.0.1:${port}/api/v9${path}`, {
        method,
        headers,
        body: payload,
        redirect: "manual",
        signal: AbortSignal.timeout(LOOPBACK_TIMEOUT),
    }).catch((error) => {
        if (error?.name !== "TimeoutError")
            throw error;
        throw new util_1.FederationRequestError("host_timeout", `This instance took longer than ${LOOPBACK_TIMEOUT / 1000} seconds to run ${method} ${path.split("?")[0]}`, 504);
    });
    const text = await response.text();
    let parsed = null;
    if (text) {
        try {
            parsed = JSON.parse(text);
        }
        catch {
            parsed = { message: text.slice(0, 2000) };
        }
    }
    const passed = Object.fromEntries(PASSED_HEADERS.flatMap((name) => (response.headers.get(name) ? [[name, response.headers.get(name)]] : [])));
    return { status: response.status, body: parsed, headers: passed };
}
const queryString = (query) => {
    if (!query || typeof query !== "object")
        return "";
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query))
        for (const entry of Array.isArray(value) ? value : [value])
            if (typeof entry === "string")
                params.append(key, entry);
    const text = params.toString();
    return text ? `?${text}` : "";
};
async function executeRelay(req, sender, raw) {
    const request = raw;
    const actor = (0, util_1.parseCanonicalId)(request.actor);
    if (!actor || actor.instance !== sender)
        throw new util_1.FederationRequestError("bad_actor", "The actor must be a user of the sending instance", 403);
    if (await (0, federationShadows_1.actorBlocked)(request.actor))
        throw new util_1.FederationRequestError("blocked", "The actor is blocked on this instance", 403);
    const method = String(request.method ?? "").toUpperCase();
    if (!util_1.RELAY_METHODS.includes(method))
        throw new util_1.FederationRequestError("bad_request", "Unsupported method", 400);
    const pathProblem = (0, util_1.relayPathProblem)(request.path);
    if (pathProblem)
        throw new util_1.FederationRequestError("bad_request", pathProblem, 400);
    const files = Array.isArray(request.files) ? request.files.filter((file) => file && typeof file.data === "string") : [];
    if (files.reduce((total, file) => total + Math.floor((file.data.length * 3) / 4), 0) > MAX_FILES_BYTES)
        throw new util_1.FederationRequestError("too_large", "Files are limited to 25 MiB", 413);
    const shadow = await (0, federationShadows_1.ensureShadow)(request.actor, request.profile);
    const shadowUser = await database_1.User.findOne({ where: { id: shadow }, select: { id: true, suspended_until: true, disabled: true } });
    if (!shadowUser || shadowUser.disabled)
        throw new util_1.FederationRequestError("blocked", "The actor can't act on this instance", 403);
    const added = (() => {
        try {
            return decodeURIComponent(/^\/channels\/[^/]+\/recipients\/([^/?]+)$/.exec(request.path)?.[1] ?? "");
        }
        catch {
            return "";
        }
    })();
    if (method === "PUT" && (0, util_1.parseCanonicalId)(added)?.instance === sender)
        await (0, federationShadows_1.ensureShadow)(added);
    const path = await localPath(`${request.path}${queryString(request.query)}`);
    if (!(0, util_1.relayRouteAllowed)(method, path.split("?")[0]))
        throw notFederated();
    const authorship = await (0, federationAuthorship_1.acceptRelayAuthorship)(sender, request.actor, method, request.path, request.authorship);
    const body = request.body === undefined ? undefined : await (0, federationIds_1.fromWire)(request.body, sender, federationShadows_1.upsertShadows);
    await assertRelayAllowed(method, path, shadow, body);
    const response = await loopback(loopbackPort(req), shadow, method, path, body, files, authorship ? { [util_1.AUTHORSHIP_HEADER]: authorship } : {});
    const answer = response.body === null ? null : await (0, federationAuthorship_1.attachStoredAuthorship)(await (0, federationIds_1.toWire)(response.body));
    if (authorship && response.status < 300 && answer && typeof answer === "object") {
        const created = (0, federationAuthorship_1.authoredRelay)(method, request.path)?.kind === "thread" ? answer.message : answer;
        await (0, federationAuthorship_1.reportAuthorshipMismatch)(sender, authorship, created).catch(() => undefined);
    }
    return { ...response, body: answer };
}
const relayUpload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage(), limits: { fileSize: MAX_FILES_BYTES, files: 10, fields: 10 } });
const parseMultipart = (req, res) => new Promise((resolve, reject) => relayUpload.any()(req, res, (error) => {
    if (error)
        return reject(error);
    const uploaded = req.files ?? [];
    if (uploaded.reduce((total, file) => total + file.size, 0) > MAX_FILES_BYTES)
        return reject(new util_1.ApiError("Files are limited to 25 MiB for other instances", 0, 413));
    const body = typeof req.body?.payload_json === "string" ? JSON.parse(req.body.payload_json) : (req.body ?? {});
    resolve({
        body,
        files: uploaded.map((file) => ({ field: file.fieldname, filename: file.originalname, content_type: file.mimetype, data: file.buffer.toString("base64") })),
    });
}));
async function relayPlan(req) {
    const segments = segmentsOf(req.path);
    if (segments.includes("ack") || segments.includes("ack-pins"))
        return null;
    if (segments[0] === "guilds" && util_1.SNOWFLAKE.test(segments[1] ?? "")) {
        const instance = await (0, federationMirrors_1.mirrorInstance)("guild", segments[1]);
        return instance ? { instance, kind: "guild", id: segments[1] } : null;
    }
    if (segments[0] === "channels" && util_1.SNOWFLAKE.test(segments[1] ?? "")) {
        const instance = await (0, federationMirrors_1.mirrorInstance)("channel", segments[1]);
        return instance ? { instance, kind: "channel", id: segments[1] } : null;
    }
    if (segments[0] === "users" && segments[1] === "@me" && segments[2] === "guilds" && util_1.SNOWFLAKE.test(segments[3] ?? "") && segments.length === 4 && req.method === "DELETE") {
        const instance = await (0, federationMirrors_1.mirrorInstance)("guild", segments[3]);
        return instance ? { instance, kind: "leave", id: segments[3] } : null;
    }
    if (segments[0] === "users" && util_1.SNOWFLAKE.test(segments[1] ?? "") && segments[2] === "profile" && req.method === "GET") {
        const instance = await (0, federationMirrors_1.mirrorInstance)("user", segments[1]);
        return instance ? { instance, kind: "user", id: segments[1] } : null;
    }
    if (segments[0] === "reporting" && req.method === "POST" && req.body && typeof req.body === "object") {
        const channel = typeof req.body.channel_id === "string" && util_1.SNOWFLAKE.test(req.body.channel_id) ? await (0, federationMirrors_1.mirrorInstance)("channel", req.body.channel_id) : null;
        const guild = !channel && typeof req.body.guild_id === "string" && util_1.SNOWFLAKE.test(req.body.guild_id) ? await (0, federationMirrors_1.mirrorInstance)("guild", req.body.guild_id) : null;
        const instance = channel ?? guild;
        return instance ? { instance, kind: "report", id: req.body.channel_id ?? req.body.guild_id } : null;
    }
    return null;
}
async function homeAutomod(req, plan, body) {
    const segments = segmentsOf(req.path);
    if (plan.kind !== "channel" || segments[2] !== "messages")
        return;
    const isCreate = req.method === "POST" && segments.length === 3;
    const isEdit = req.method === "PATCH" && segments.length === 4;
    if (!isCreate && !isEdit)
        return;
    const message = (body && typeof body === "object" ? body : {});
    await (0, quarantine_1.enforceQuarantine)({ user_id: req.user_id, federated: !!req.user?.federated_instance, bot: req.user_bot, rights: req.rights }, {
        content: typeof message.content === "string" && !message.encrypted ? message.content : "",
        attachments: Array.isArray(message.attachments) ? message.attachments.length : 0,
        embeds: Array.isArray(message.embeds) ? message.embeds.length : 0,
        channel_id: plan.id,
    });
    if (message.encrypted)
        return;
    const poll = (message.poll && typeof message.poll === "object" ? message.poll : {});
    const text = [message.content, poll.question?.text, ...(poll.answers ?? []).map((answer) => answer.poll_media?.text)].filter((entry) => typeof entry === "string").join("\n");
    if (!text)
        return;
    const channel = await database_1.Channel.findOne({ where: { id: plan.id }, select: { id: true, guild_id: true } });
    await (0, instanceAutomod_1.enforceMessageAutomod)({ user_id: req.user_id, text, edit: isEdit, guild_id: channel?.guild_id, channel_id: plan.id });
}
async function afterRelay(req, plan, status, body) {
    const segments = segmentsOf(req.path);
    if (status >= 300)
        return;
    if (plan.kind === "leave") {
        await database_1.Member.delete({ id: req.user_id, guild_id: plan.id });
        await (0, util_1.dropGuildTags)(plan.id, [req.user_id]);
        await (0, util_1.emitEvent)({ event: "GUILD_DELETE", data: { id: plan.id }, user_id: req.user_id, origin: "federation" });
        const remaining = await database_1.Member.createQueryBuilder("member")
            .innerJoin(database_1.User, "user", "user.id = member.id")
            .where("member.guild_id = :guild_id", { guild_id: plan.id })
            .andWhere("user.federated_instance IS NULL")
            .getCount();
        if (!remaining)
            await (0, federationMirrors_1.deleteMirrorGuild)(plan.id);
        return;
    }
    if (req.method !== "GET" || !body || typeof body !== "object")
        return;
    if (plan.kind === "guild" && segments.length === 2)
        await (0, federationMirrors_1.upsertMirrorGuild)({ ...body, id: plan.id, channels: undefined, members: undefined }, plan.instance);
    else if (plan.kind === "guild" && segments.length === 3 && segments[2] === "channels" && Array.isArray(body))
        await (0, federationMirrors_1.syncMirrorChannels)(plan.id, plan.instance, body);
    else if (plan.kind === "channel" && segments.length === 2) {
        const channel = body;
        if (typeof channel.guild_id === "string" && (await (0, federationMirrors_1.mirrorInstance)("guild", channel.guild_id)) === plan.instance)
            await (0, federationMirrors_1.upsertMirrorChannel)({ ...channel, id: plan.id }, plan.instance, channel.guild_id);
    }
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
const remoteProfileQuery = (query) => {
    const kept = query.filter(([key]) => key !== "guild_id");
    const wantsCount = kept.some(([key, values]) => key === "with_mutual_friends_count" && values[0] === "true");
    return wantsCount && !kept.some(([key]) => key === "with_mutual_friends") ? [...kept, ["with_mutual_friends", ["true"]]] : kept;
};
const friendIds = async (user_id) => new Set((await database_1.Relationship.find({ where: { from_id: user_id, type: schemas_1.RelationshipType.FRIEND }, select: { id: true, to_id: true } })).map((row) => row.to_id));
async function mutualFriendIds(viewer, target, relayed = []) {
    const [mine, theirs] = await Promise.all([friendIds(viewer), friendIds(target)]);
    const ids = new Set([...mine].filter((id) => theirs.has(id)));
    for (const user of relayed) {
        const id = user && typeof user === "object" && typeof user.id === "string" ? user.id : null;
        if (id && mine.has(id))
            ids.add(id);
    }
    ids.delete(viewer);
    ids.delete(target);
    return [...ids];
}
async function remoteMutualFriends(viewer_id, target_id) {
    const instance = await (0, federationMirrors_1.mirrorInstance)("user", target_id);
    if (!instance)
        return [];
    const viewer = await database_1.User.findOne({ where: { id: viewer_id }, select: PROFILE_SELECT });
    if (!viewer)
        return [];
    const response = await (0, exports.relayToHost)(instance, viewer, "GET", `/users/${target_id}/profile`, undefined, { with_mutual_friends: ["true"] }).catch(() => null);
    const body = response?.status === 200 && response.body && typeof response.body === "object" ? response.body : {};
    return Array.isArray(body.mutual_friends) ? body.mutual_friends : [];
}
async function mergeRemoteProfile(viewer, target, profile, query) {
    const shadow = await database_1.User.findOne({ where: { id: target }, select: { id: true, badge_ids: true, pride_badges: true, federated_instance: true } });
    profile.badges = shadow ? await (0, remoteBadges_1.localProfileBadges)(shadow) : [];
    profile.guild_badges = [];
    if (query.with_mutual_guilds === "true") {
        const [mine, theirs] = await Promise.all([viewer, target].map((id) => database_1.Member.find({ where: { id }, select: { index: true, guild_id: true, nick: true } })));
        const own = new Set(mine.map((row) => row.guild_id));
        profile.mutual_guilds = theirs.filter((row) => own.has(row.guild_id)).map((row) => ({ id: row.guild_id, nick: row.nick ?? null }));
    }
    if (query.with_mutual_friends === "true" || query.with_mutual_friends_count === "true") {
        const ids = await mutualFriendIds(viewer, target, Array.isArray(profile.mutual_friends) ? profile.mutual_friends : []);
        profile.mutual_friends_count = ids.length;
        if (query.with_mutual_friends === "true")
            profile.mutual_friends = ids.length
                ? (await database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, select: Object.fromEntries(schemas_1.PublicUserProjection.map((key) => [key, true])) })).map((user) => user.toPartialUser())
                : [];
        else
            delete profile.mutual_friends;
    }
    const guild_id = query.guild_id;
    if (guild_id && util_1.SNOWFLAKE.test(guild_id)) {
        const member = await database_1.Member.findOne({ where: { id: target, guild_id }, relations: { roles: true } });
        if (member)
            profile.guild_member = { ...member.toPublicMember(), roles: member.roles.filter((role) => role.id !== guild_id).map((role) => role.id), user: profile.user };
    }
}
async function plaintextToPrivateMirror(method, segments, plan, body) {
    if (plan.kind !== "channel" || segments[2] !== "messages")
        return false;
    const raw = body && typeof body === "object" ? body : {};
    const sending = method === "POST" && segments.length === 3;
    const editing = method === "PATCH" && segments.length === 4 && ["content", "embeds", "attachments", "sticker_ids", "poll"].some((key) => raw[key] !== undefined && raw[key] !== null);
    if (!sending && !editing)
        return false;
    if (raw.encrypted && typeof raw.encrypted === "object")
        return false;
    const channel = await database_1.Channel.findOne({ where: { id: plan.id }, select: { id: true, guild_id: true } });
    return !!channel && !channel.guild_id;
}
async function homeRelay(req, res, next) {
    try {
        if (!req.user_id || req.federationRelay || !util_1.Config.get().federation.enabled)
            return next();
        const segments = segmentsOf(req.path);
        if (segments[0] === "users" && segments[1] === "@me" && segments[2] === "relationships" && segments.length === 3 && req.method === "POST") {
            const username = typeof req.body?.username === "string" ? req.body.username : "";
            if (username.includes("@")) {
                const found = await (0, federationShadows_1.lookupRemoteHandle)(username).catch(() => null);
                if (found) {
                    const shadow = await database_1.User.findOne({ where: { id: found }, select: { id: true, username: true } });
                    if (shadow)
                        req.body = { ...req.body, username: shadow.username, discriminator: null };
                }
            }
            return next();
        }
        const plan = await relayPlan(req);
        if (!plan)
            return next();
        const multipart = req.is("multipart/form-data");
        const { body, files } = multipart ? await parseMultipart(req, res) : { body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body, files: [] };
        if (await plaintextToPrivateMirror(req.method, segmentsOf(req.path), plan, body))
            return res.status(400).json({ message: "Messages in a conversation with another instance must be end-to-end encrypted", code: 90002 });
        await homeAutomod(req, plan, body);
        const own = (0, federationNetwork_1.ownInstance)();
        const user = await database_1.User.findOneOrFail({ where: { id: req.user_id }, select: PROFILE_SELECT });
        const path = await wirePath(req.path);
        const authored = (0, federationAuthorship_1.authoredRelay)(req.method, path);
        if (authored?.kind === "create" && body && typeof body === "object" && (body.nonce === undefined || body.nonce === null))
            body.nonce = util_1.Snowflake.generate();
        const wireBody = body === undefined ? undefined : await (0, federationIds_1.toWire)(body);
        const authorship = authored
            ? await (0, federationAuthorship_1.homeAuthorship)({
                method: req.method,
                path,
                user_id: req.user_id,
                host: plan.instance,
                body: wireBody,
                files,
                current: async () => {
                    const answer = await (0, federationNetwork_1.signedFetch)(plan.instance, "POST", "/federation/v2/relay", {
                        actor: `@${req.user_id}@${own}`,
                        method: "GET",
                        path: path.split("?")[0],
                        query: {},
                        profile: (0, federationShadows_1.profileOf)(user),
                    });
                    return answer.status === 200 && answer.body?.status === 200 ? answer.body.body : null;
                },
            })
            : null;
        const query = Object.entries(req.query).flatMap(([key, value]) => typeof value === "string" ? [[key, [value]]] : Array.isArray(value) ? [[key, value.map(String)]] : []);
        const profile = plan.kind === "user" && req.method === "GET" && segments[2] === "profile";
        const relayed = profile ? remoteProfileQuery(query) : query;
        const queryMap = await (0, federationIds_1.canonicalIds)(relayed.flatMap(([, values]) => values));
        const wireQuery = Object.fromEntries(relayed.map(([key, values]) => [key, values.map((value) => queryMap.get(value) ?? value)]));
        const response = await (0, federationNetwork_1.signedFetch)(plan.instance, "POST", "/federation/v2/relay", {
            actor: `@${req.user_id}@${own}`,
            method: req.method,
            path,
            query: wireQuery,
            body: wireBody,
            files: files.length ? files : undefined,
            profile: (0, federationShadows_1.profileOf)(user),
            ...(authorship && { authorship }),
        }).catch((error) => {
            throw (0, federationNetwork_1.hostTransportError)(plan.instance, error);
        });
        if (response.status !== 200 || !response.body || typeof response.body.status !== "number") {
            const error = typeof response.body?.error === "string" ? response.body.error.slice(0, 500) : `The instance that hosts this answered ${response.status}`;
            return res.status(response.status === 403 ? 403 : response.status === 404 ? 404 : response.status === 429 ? 429 : 502).json({ message: error, code: 0 });
        }
        if (response.body.body !== null && response.body.body !== undefined)
            await (0, federationAuthorship_1.guardIncoming)(response.body.body, plan.instance);
        const translated = response.body.body === null || response.body.body === undefined ? null : (0, util_1.applyAuthorshipPlaceholders)(await (0, federationIds_1.fromWire)(response.body.body, plan.instance, federationShadows_1.upsertShadows));
        const uploads = /^\/channels\/\d+\/attachments\/?$/.test(req.path) && translated && typeof translated === "object" ? translated.attachments : null;
        if (Array.isArray(uploads))
            for (const attachment of uploads) {
                if (!attachment || typeof attachment !== "object" || typeof attachment.upload_url !== "string")
                    continue;
                const rewritten = await (0, federationMedia_1.rewriteUploadUrl)(attachment.upload_url, plan.instance);
                if (!rewritten)
                    return res.status(502).json({ message: "The instance that hosts this answered with an upload address outside its CDN", code: 0 });
                attachment.upload_url = rewritten;
            }
        await afterRelay(req, plan, response.body.status, translated);
        if (profile && response.body.status === 200 && translated && typeof translated === "object")
            await mergeRemoteProfile(req.user_id, plan.id, translated, Object.fromEntries(query.map(([key, values]) => [key, values[0]])));
        for (const [name, value] of Object.entries(response.body.headers ?? {}))
            if (PASSED_HEADERS.includes(name))
                res.setHeader(name, value);
        if (translated === null || response.body.status === 204)
            return res.status(response.body.status).end();
        return res.status(response.body.status).json(translated);
    }
    catch (error) {
        if (error instanceof util_1.FederationRequestError)
            return res.status(error.status === 401 ? 502 : error.status).json({ message: error.message, code: 0 });
        return next(error);
    }
}
const relayToHost = async (instance, actor, method, path, body, query) => {
    const own = (0, federationNetwork_1.ownInstance)();
    const response = await (0, federationNetwork_1.signedFetch)(instance, "POST", "/federation/v2/relay", {
        actor: `@${actor.id}@${own}`,
        method,
        path: await wirePath(path),
        ...(query && { query }),
        body: body === undefined ? undefined : await (0, federationIds_1.toWire)(body),
        profile: (0, federationShadows_1.profileOf)(actor),
    }).catch((error) => {
        throw (0, federationNetwork_1.hostTransportError)(instance, error);
    });
    if (response.status !== 200 || !response.body || typeof response.body !== "object" || typeof response.body.status !== "number")
        throw (0, federationNetwork_1.hostAnswerError)(instance, response.status, response.body);
    if (response.body.body != null)
        await (0, federationAuthorship_1.guardIncoming)(response.body.body, instance);
    return { ...response.body, body: response.body.body == null ? null : (0, util_1.applyAuthorshipPlaceholders)(await (0, federationIds_1.fromWire)(response.body.body, instance, federationShadows_1.upsertShadows)) };
};
exports.relayToHost = relayToHost;
//# sourceMappingURL=federationRelay.js.map