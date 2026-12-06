"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.remoteFailure = exports.JOIN_DEADLINE = exports.JOIN_REQUEST_TIMEOUT = void 0;
exports.withDeadline = withDeadline;
exports.previewRemoteInvite = previewRemoteInvite;
exports.joinRemoteInvite = joinRemoteInvite;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federationIds_1 = require("./federationIds");
const federationMirrors_1 = require("./federationMirrors");
const federationNetwork_1 = require("./federationNetwork");
const federationRelay_1 = require("./federationRelay");
const federationShadows_1 = require("./federationShadows");
const federationVoice_1 = require("./federationVoice");
exports.JOIN_REQUEST_TIMEOUT = 20_000;
exports.JOIN_DEADLINE = 28_000;
const UNKNOWN_SENDER_RETRY = 3_000;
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
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const remoteFailure = (error) => {
    if (error instanceof util_1.FederationRequestError)
        return { status: error.status === 401 ? 403 : error.status, body: { code: 0, message: error.message, meowcord_code: error.code } };
    if (error instanceof util_1.ApiError)
        return { status: error.httpStatus, body: { code: error.code, message: error.message } };
    console.error("[Federation] A request to another instance failed on this instance:", error);
    return { status: 500, body: { code: 0, message: "Something went wrong on this instance while talking to the other instance. Try again.", meowcord_code: "internal" } };
};
exports.remoteFailure = remoteFailure;
function withDeadline(work, ms, late) {
    let timer;
    const expired = new Promise((_, reject) => {
        timer = setTimeout(() => {
            work.catch((error) => console.warn("[Federation] Work that missed its deadline failed later:", error?.message ?? error));
            reject(late());
        }, ms);
    });
    return Promise.race([work, expired]).finally(() => clearTimeout(timer));
}
async function assertRemote(instance, code) {
    if (!(0, util_1.isInstanceId)(instance) || instance === (0, federationNetwork_1.ownInstance)())
        throw new util_1.ApiError("Unknown instance", 10_000, 404);
    if (!/^[A-Za-z0-9-]{1,64}$/.test(code))
        throw new util_1.ApiError("Unknown Invite", 10_006, 404);
    const decision = await (0, federationNetwork_1.trustDecision)(instance);
    if (!decision.trust)
        throw new util_1.FederationRequestError("not_federated", `This instance doesn't federate with ${instance}. ${decision.detail}`, 403);
}
async function previewRemoteInvite(user_id, instance, code) {
    try {
        await assertRemote(instance, code);
        const user = await database_1.User.findOneOrFail({ where: { id: user_id }, select: PROFILE_SELECT });
        const response = await (0, federationRelay_1.relayToHost)(instance, user, "GET", `/invites/${encodeURIComponent(code)}`);
        if (response.body && typeof response.body === "object" && !Array.isArray(response.body))
            (0, util_1.capRemoteInvite)(response.body);
        return { status: response.status, body: response.body };
    }
    catch (error) {
        return (0, exports.remoteFailure)(error);
    }
}
const askHost = (instance, user, code, timeoutMs) => (0, federationNetwork_1.signedFetch)(instance, "POST", "/federation/v2/join", { actor: `@${user.id}@${(0, federationNetwork_1.ownInstance)()}`, code, profile: (0, federationShadows_1.profileOf)(user) }, timeoutMs).catch((error) => {
    throw (0, federationNetwork_1.hostTransportError)(instance, error);
});
async function joinThroughHost(user_id, instance, code) {
    const started = Date.now();
    await assertRemote(instance, code);
    const user = await database_1.User.findOneOrFail({ where: { id: user_id }, select: PROFILE_SELECT });
    (0, federationMirrors_1.recordJoinIntent)(instance, user_id);
    let response = await askHost(instance, user, code, exports.JOIN_REQUEST_TIMEOUT);
    if (response.status === 403 && response.body?.code === "unknown_sender") {
        await sleep(UNKNOWN_SENDER_RETRY);
        const left = exports.JOIN_DEADLINE - (Date.now() - started) - 2_000;
        if (left >= 2_000)
            response = await askHost(instance, user, code, Math.min(exports.JOIN_REQUEST_TIMEOUT, Math.round(left)));
    }
    if (response.status !== 200)
        throw (0, federationNetwork_1.hostAnswerError)(instance, response.status, response.body);
    if (!response.body || typeof response.body !== "object" || "raw" in response.body || !("invite" in response.body || "snapshot" in response.body))
        throw (0, federationNetwork_1.hostAnswerError)(instance, response.status, response.body ?? {});
    const data = (await (0, federationIds_1.fromWire)(response.body, instance, federationShadows_1.upsertShadows));
    if (data.invite && typeof data.invite === "object")
        (0, util_1.capRemoteInvite)(data.invite);
    if (!data.snapshot) {
        const invite = data.invite ?? {};
        return { status: 200, body: { ...invite, new_member: !!invite.show_verification_form, meowcord_pending: true } };
    }
    const snapshot = data.snapshot;
    const localGuild = String(snapshot.guild.id);
    if (Array.isArray(snapshot.members))
        snapshot.members = snapshot.members.slice(0, util_1.REMOTE_LIST_LIMITS.members);
    const name = typeof snapshot.guild.name === "string" ? snapshot.guild.name.slice(0, 100) : "the server";
    const existed = await database_1.Guild.exists({ where: { id: localGuild } });
    let guild_id;
    try {
        guild_id = await (0, federationMirrors_1.serialized)(`guild:${localGuild}`, async () => {
            const id = await (0, federationMirrors_1.upsertMirrorGuild)(snapshot.guild, instance);
            if (!id)
                throw new util_1.ApiError("That server clashes with an object on this instance", 0, 409);
            for (const member of snapshot.members ?? [])
                await (0, federationMirrors_1.upsertMirrorMember)(member, id);
            if (snapshot.member)
                await (0, federationMirrors_1.upsertMirrorMember)({ ...snapshot.member, user: { id: user_id } }, id, { joining: user_id });
            if (!(await database_1.Member.exists({ where: { id: user_id, guild_id: id } })))
                await (0, federationMirrors_1.upsertMirrorMember)({ user: { id: user_id }, roles: [] }, id, { joining: user_id });
            for (const state of Array.isArray(snapshot.guild.voice_states) ? snapshot.guild.voice_states : [])
                if (state && typeof state === "object")
                    await (0, federationVoice_1.applyRemoteVoiceState)(state, { guild_id: id }, false);
            const count = Number(snapshot.guild.member_count);
            if (Number.isSafeInteger(count) && count >= 0)
                await database_1.Guild.update({ id }, { member_count: count });
            return id;
        });
    }
    catch (error) {
        if (error instanceof util_1.ApiError)
            throw error;
        console.error(`[Federation] Copying ${localGuild} from ${instance} failed:`, error);
        if (!existed)
            await (0, federationMirrors_1.deleteMirrorGuild)(localGuild).catch((cleanup) => console.error(`[Federation] Removing the partial copy of ${localGuild} failed:`, cleanup));
        throw new util_1.FederationRequestError("mirror_failed", `You joined ${name} on ${instance}, but this instance couldn't copy the server. Joining again is safe, so try again.`, 502);
    }
    const guild = await (0, federationMirrors_1.guildCreatePayload)(guild_id, user_id).catch((error) => {
        console.error(`[Federation] Building GUILD_CREATE for ${guild_id} failed:`, error);
        return null;
    });
    if (guild)
        await (0, util_1.emitEvent)({ event: "GUILD_CREATE", data: guild, user_id, origin: "federation" }).catch((error) => console.error(`[Federation] Sending GUILD_CREATE for ${guild_id} failed:`, error));
    return { status: 200, body: { ...(data.invite ?? {}), guild_id, new_member: true, ...(guild && { meowcord_guild: guild }) } };
}
async function joinRemoteInvite(user_id, instance, code) {
    try {
        return await withDeadline(joinThroughHost(user_id, instance, code), exports.JOIN_DEADLINE, () => new util_1.FederationRequestError("join_timeout", `Joining through ${instance} took longer than ${exports.JOIN_DEADLINE / 1000} seconds. If ${instance} let you in, the server shows up in your list once this instance finishes copying it.`, 504));
    }
    catch (error) {
        return (0, exports.remoteFailure)(error);
    }
}
//# sourceMappingURL=federationHome.js.map