"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.federationStatus = exports.guildRegistryStatus = exports.ensurePermanentInvite = exports.invalidateSignedDiscoveryList = exports.signedDiscoveryList = exports.guildSplashUrl = exports.ownDiscoveryGuilds = exports.guildIconUrl = exports.permanentInvite = exports.remoteDiscoveryCandidates = exports.directoryGuild = exports.searchDirectory = exports.cachedDirectory = exports.invalidateDirectory = exports.directory = exports.proxiedImage = exports.announceSoon = exports.announce = exports.announceStatsFor = exports.announceContacts = exports.refreshPeers = exports.refreshRegistry = exports.localBlocks = exports.liveDocument = exports.currentDocument = exports.resetRegistryState = exports.loadState = exports.wellKnownDocument = exports.registrationState = exports.instanceId = exports.instanceUrl = void 0;
exports.runFederationCycle = runFederationCycle;
exports.startFederation = startFederation;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Sql_1 = require("@spacebar/database/Sql");
const federationMedia_1 = require("./federationMedia");
const federationMoves_1 = require("./federationMoves");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const STATE_ID = "instance";
const FETCH_INTERVAL = 5 * 60 * 1000;
const ANNOUNCE_INTERVAL = 24 * 60 * 60 * 1000;
const PEER_LIMIT = 200;
const PEER_CONCURRENCY = 4;
const revision = (0, util_1.getRevInfoOrFail)();
let cached = null;
let refreshing = null;
let announcing = null;
let timer;
let initial;
let stopping = false;
let movesAnnouncedAt = 0;
const instanceUrl = () => {
    const { general, api } = util_1.Config.get();
    const server = general.serverName?.trim();
    if (server && /^https?:\/\//.test(server) && URL.canParse(server))
        return new URL(server).origin;
    if (server && /^[a-z0-9.-]+(?::\d+)?$/i.test(server))
        return `https://${server.toLowerCase()}`;
    const endpoint = api.endpointPublic;
    return endpoint && URL.canParse(endpoint) ? new URL(endpoint).origin : null;
};
exports.instanceUrl = instanceUrl;
const instanceId = () => (0, util_1.instanceIdFromUrl)((0, exports.instanceUrl)());
exports.instanceId = instanceId;
const absolute = (value, base) => (value && URL.canParse(value, base) ? new URL(value, base).href : null);
const registrationState = () => {
    const { register } = util_1.Config.get();
    if (register.disabled || !register.allowNewRegistration)
        return "closed";
    if (register.requireInvite)
        return "invite";
    if (register.requireApproval)
        return "approval";
    return "open";
};
exports.registrationState = registrationState;
const wellKnownDocument = () => {
    const url = (0, exports.instanceUrl)();
    const id = (0, exports.instanceId)();
    if (!url || !id || !util_1.FederationKey.ready)
        return null;
    const { federation, general } = util_1.Config.get();
    return {
        protocol: util_1.FEDERATION_PROTOCOL,
        software: "meowcord",
        version: revision.rev ?? "unknown",
        id,
        url,
        name: (0, util_1.instanceName)(),
        description: general.instanceDescription ?? "",
        icon_url: absolute((0, util_1.brandImageUrls)().icon ?? "/static/logo.png", url),
        public_key: util_1.FederationKey.publicKey,
        registration: (0, exports.registrationState)(),
        federation: { enabled: federation.enabled, accepts_unlisted: federation.allowUnlistedPeers },
        discovery_url: `${url}/.well-known/meowcord/discovery`,
        ...((0, federationMoves_1.ownMoveStatements)().length && { moved_from: (0, federationMoves_1.ownMoveStatements)() }),
    };
};
exports.wellKnownDocument = wellKnownDocument;
const loadState = async () => (await database_1.FederationState.findOne({ where: { id: STATE_ID } })) ?? database_1.FederationState.create({ id: STATE_ID });
exports.loadState = loadState;
const resetRegistryState = async () => {
    const state = await (0, exports.loadState)();
    Object.assign(state, { document: null, signature: null, key_id: null, sequence: null, issued_at: null, expires_at: null, accepted_at: null, last_error: null });
    await state.save();
    cached = null;
    (0, exports.invalidateDirectory)();
};
exports.resetRegistryState = resetRegistryState;
const currentDocument = async (state) => {
    const row = state ?? (await database_1.FederationState.findOne({ where: { id: STATE_ID } }));
    if (!row?.document || !row.signature)
        return null;
    const key = util_1.Config.get().federation.registry.publicKey;
    if (cached?.raw === row.document && cached.key === key)
        return cached.document;
    let document = null;
    try {
        document = (0, util_1.acceptRegistryDocument)({ payload: Buffer.from(row.document, "utf8").toString("base64url"), signature: row.signature, key_id: row.key_id ?? "" }, { publicKey: key, now: new Date(0) }).document;
    }
    catch (error) {
        console.warn("[Federation] The stored registry document no longer verifies:", error.message);
    }
    cached = { raw: row.document, key, document };
    return document;
};
exports.currentDocument = currentDocument;
const liveDocument = async () => {
    if (!util_1.Config.get().federation.enabled)
        return null;
    const document = await (0, exports.currentDocument)();
    return (0, util_1.isDocumentLive)(document) ? document : null;
};
exports.liveDocument = liveDocument;
const localBlocks = async () => {
    const rows = await database_1.FederationBlock.find();
    return {
        instances: rows.filter((row) => row.kind === "instance").map((row) => row.target),
        guilds: rows.filter((row) => row.kind === "guild").map((row) => row.target),
        users: rows.filter((row) => row.kind === "user").map((row) => row.target),
    };
};
exports.localBlocks = localBlocks;
const readJson = async (response) => {
    const body = Buffer.from(await response.arrayBuffer()).toString("utf8");
    try {
        return JSON.parse(body);
    }
    catch {
        throw new Error(`answered ${response.status} with something that isn't JSON`);
    }
};
const registryUrl = (path) => `${util_1.Config.get().federation.registry.url.replace(/\/+$/, "")}${path}`;
const refreshRegistry = () => {
    if (refreshing)
        return refreshing;
    refreshing = (async () => {
        const state = await (0, exports.loadState)();
        if (!util_1.Config.get().federation.enabled)
            return state;
        state.last_fetch_at = new Date();
        try {
            const response = await (0, util_1.fetchPublicUrl)(registryUrl("/v1/registry"), { headers: { accept: "application/json" } }, 2, { maxBytes: 16 * 1024 * 1024, timeoutMs: 20000 });
            if (!response.ok)
                throw new Error(`The registry answered ${response.status}`);
            const envelope = await readJson(response);
            const { document, payload } = (0, util_1.acceptRegistryDocument)(envelope, {
                publicKey: util_1.Config.get().federation.registry.publicKey,
                lastSequence: state.sequence == null ? null : Number(state.sequence),
            });
            Object.assign(state, {
                document: payload,
                signature: envelope.signature,
                key_id: envelope.key_id,
                sequence: String(document.sequence),
                issued_at: new Date(document.issued_at),
                expires_at: new Date(document.expires_at),
                accepted_at: new Date(),
                last_error: null,
            });
        }
        catch (error) {
            state.last_error = error.message.slice(0, 1000);
        }
        await state.save();
        (0, exports.invalidateDirectory)();
        await syncMoves(state).catch((error) => console.warn("[Federation] Could not process instance moves:", error.message));
        await (0, exports.refreshPeers)().catch((error) => console.warn("[Federation] Could not refresh peer discovery lists:", error.message));
        return state;
    })().finally(() => {
        refreshing = null;
    });
    return refreshing;
};
exports.refreshRegistry = refreshRegistry;
const syncMoves = async (state) => {
    const document = await (0, exports.currentDocument)(state);
    await (0, federationMoves_1.resumeMoves)();
    if (!(0, util_1.isDocumentLive)(document))
        return;
    await (0, federationMoves_1.learnRegistryMoves)(document);
    await (0, federationMoves_1.rememberKeys)(document.instances
        .filter((instance) => instance.state === "active" || instance.state === "listed")
        .map((instance) => ({ instance: instance.id, public_key: instance.public_key })), "registry");
};
const fetchJson = async (url) => {
    const response = await (0, util_1.fetchPublicUrl)(url, { headers: { accept: "application/json" }, redirect: "error" }, 0, { maxBytes: 2 * 1024 * 1024, timeoutMs: 15000 });
    if (!response.ok)
        throw new Error(`${url} answered ${response.status}`);
    return readJson(response);
};
const peerCandidates = async (document) => {
    const { federation } = util_1.Config.get();
    const ownId = (0, exports.instanceId)();
    const local = await (0, exports.localBlocks)();
    const blocks = (0, util_1.blockSets)(document, local);
    const listed = document
        ? document.instances
            .filter((instance) => (instance.state === "active" || instance.state === "listed") && instance.public_key && instance.id !== ownId && !blocks.instance(instance.id))
            .map((instance) => ({ id: instance.id, url: instance.url, public_key: instance.public_key, listed: true }))
        : [];
    const plainHttp = (id) => id.endsWith(":80") || ((0, util_1.isPrivateInstanceId)(id) && util_1.Config.get().security.allowPrivateNetworkRequests);
    const peers = (0, util_1.effectivePeers)(federation.peers, { allowUnlistedPeers: federation.allowUnlistedPeers, ownId, document, local }).map((id) => ({
        id,
        url: plainHttp(id) ? `http://${id.replace(/:80$/, "")}` : `https://${id}`,
        public_key: null,
        listed: false,
    }));
    return [...listed, ...peers].slice(0, PEER_LIMIT);
};
const refreshPeer = async (candidate) => {
    const row = (await database_1.FederationPeer.findOne({ where: { id: candidate.id } })) ?? database_1.FederationPeer.create({ id: candidate.id });
    row.fetched_at = new Date();
    try {
        let key = candidate.public_key;
        let discoveryUrl = `${candidate.url}/.well-known/meowcord/discovery`;
        if (!candidate.listed) {
            const wellKnown = (0, util_1.parseWellKnown)(await fetchJson(`${candidate.url}/.well-known/meowcord`), candidate.id);
            if (row.public_key && row.public_key !== wellKnown.public_key)
                throw new Error("Its public key changed since it was added. Remove the peer and add it again to accept the new key.");
            row.public_key = wellKnown.public_key;
            row.well_known = JSON.stringify(wellKnown);
            key = wellKnown.public_key;
            await (0, federationMoves_1.rememberKeys)([{ instance: candidate.id, public_key: wellKnown.public_key }], "peer");
            discoveryUrl = wellKnown.discovery_url;
        }
        else
            row.public_key = key;
        const list = (0, util_1.acceptDiscoveryList)(await fetchJson(discoveryUrl), candidate.id, key);
        row.discovery = JSON.stringify(list.guilds);
        row.error = null;
    }
    catch (error) {
        row.error = error.message.slice(0, 1000);
    }
    await row.save();
};
const refreshPeers = async () => {
    const document = await (0, exports.liveDocument)();
    const candidates = await peerCandidates(document);
    const ids = candidates.map((candidate) => candidate.id);
    if (ids.length)
        await database_1.FederationPeer.delete({ id: (0, typeorm_1.Not)((0, typeorm_1.In)(ids)) });
    else
        await database_1.FederationPeer.createQueryBuilder().delete().execute();
    const queue = [...candidates];
    await Promise.all(Array.from({ length: PEER_CONCURRENCY }, async () => {
        for (let next = queue.shift(); next && !stopping; next = queue.shift())
            await refreshPeer(next);
    }));
    (0, exports.invalidateDirectory)();
};
exports.refreshPeers = refreshPeers;
const announceContacts = async (id) => {
    const chosen = (0, util_1.contactNames)(util_1.Config.get().federation.contacts ?? []);
    const query = database_1.User.createQueryBuilder("u")
        .select(["u.id", "u.username"])
        .where("u.deleted = false AND u.disabled = false AND u.bot = false AND u.system = false")
        .andWhere("u.federated_instance IS NULL AND u.discriminator = :zero", { zero: "0" });
    if (chosen.length)
        query.andWhere("u.username IN (:...chosen)", { chosen });
    else
        query.andWhere("(u.rights & :operator) != 0", { operator: 1 });
    const users = await query.orderBy("u.id", "ASC").limit(util_1.MAX_ANNOUNCE_CONTACTS).getMany();
    const found = new Set(users.map((user) => user.username));
    return (0, util_1.contactHandles)(chosen.length ? chosen.filter((name) => found.has(name)) : [...found], id);
};
exports.announceContacts = announceContacts;
const announceStatsFor = async () => {
    const since = String(BigInt(Date.now() - 24 * 60 * 60 * 1000 - util_1.Snowflake.EPOCH) << 22n);
    const [users, servers, messages] = await Promise.all([
        database_1.User.createQueryBuilder("u").where("u.deleted = false AND u.bot = false AND u.system = false AND u.federated_instance IS NULL").getCount(),
        database_1.Guild.createQueryBuilder("g").where("g.federated_instance IS NULL").getCount(),
        database_1.Message.createQueryBuilder("m")
            .innerJoin(database_1.User, "author", "author.id = m.author_id")
            .where("m.id > :since", { since })
            .andWhere("author.federated_instance IS NULL")
            .getCount(),
    ]);
    return (0, util_1.announceStats)({ users, servers, messages_24h: messages });
};
exports.announceStatsFor = announceStatsFor;
const announce = (manual = false) => {
    if (announcing)
        return announcing;
    announcing = (async () => {
        const state = await (0, exports.loadState)();
        const { federation } = util_1.Config.get();
        const id = (0, exports.instanceId)();
        const refusal = !federation.enabled ? "Federation is turned off." : !manual && !federation.announce ? "Announcing is turned off." : (0, util_1.announceRefusal)(id);
        state.announced_at = new Date();
        if (refusal) {
            Object.assign(state, { announce_status: "skipped", announce_error: refusal });
            return state.save();
        }
        try {
            const contacts = await (0, exports.announceContacts)(id).catch((error) => {
                console.warn("[Federation] Couldn't list the announce contacts:", error);
                return undefined;
            });
            const stats = (federation.announceStats ?? true)
                ? await (0, exports.announceStatsFor)().catch((error) => {
                    console.warn("[Federation] Couldn't count the announce stats:", error);
                    return undefined;
                })
                : undefined;
            const envelope = (0, util_1.signEnvelope)((0, util_1.announcePayload)(id, new Date(), undefined, contacts, stats), util_1.FederationKey.privateKey, id);
            const response = await (0, util_1.fetchPublicUrl)(registryUrl("/v1/announce"), { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(envelope) }, 0, { maxBytes: 64 * 1024, timeoutMs: 20000 });
            const body = await readJson(response).catch(() => ({}));
            if (!response.ok)
                throw new Error(`The registry answered ${response.status}${body?.message ? `: ${body.message}` : ""}`);
            Object.assign(state, { announce_status: typeof body?.status === "string" ? body.status.slice(0, 32) : "sent", announce_error: null });
        }
        catch (error) {
            Object.assign(state, { announce_status: "failed", announce_error: error.message.slice(0, 1000) });
        }
        return state.save();
    })().finally(() => {
        announcing = null;
    });
    return announcing;
};
exports.announce = announce;
let announceTimer = null;
const announceSoon = (delayMs = 30_000) => {
    (0, exports.invalidateSignedDiscoveryList)();
    if (announceTimer)
        clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
        announceTimer = null;
        (0, exports.announce)().catch(() => { });
    }, delayMs);
    announceTimer.unref?.();
};
exports.announceSoon = announceSoon;
const proxiedImage = (value) => {
    if (!value || !URL.canParse(value))
        return null;
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? (0, util_1.externalProxyUrl)(url) : null;
};
exports.proxiedImage = proxiedImage;
const peerDirectory = async (document) => {
    const { federation } = util_1.Config.get();
    const rows = await database_1.FederationPeer.find();
    const peerIds = new Set((0, util_1.effectivePeers)(federation.peers, { allowUnlistedPeers: federation.allowUnlistedPeers, ownId: (0, exports.instanceId)(), document, local: await (0, exports.localBlocks)() }));
    const peers = rows.flatMap((row) => {
        if (!peerIds.has(row.id) || !row.well_known)
            return [];
        const known = JSON.parse(row.well_known);
        return [{ id: row.id, name: known.name, description: known.description, icon_url: known.icon_url, url: known.url, registration: known.registration }];
    });
    const remoteGuilds = rows.flatMap((row) => (row.discovery ? JSON.parse(row.discovery) : []));
    return { peers, remoteGuilds, rows };
};
const directory = async () => {
    const { federation } = util_1.Config.get();
    if (!federation.enabled)
        return { available: false, reason: "disabled" };
    const document = await (0, exports.liveDocument)();
    if (!document)
        return { available: false, reason: "no_registry" };
    const { peers, remoteGuilds, rows } = await peerDirectory(document);
    const verifiedIds = new Set((await database_1.FederationVerifiedGuild.find()).map((row) => row.id));
    const listings = new Map(rows.filter((row) => row.discovery && !row.error).map((row) => [row.id, new Set(JSON.parse(row.discovery).map((guild) => guild.id))]));
    const result = (0, util_1.buildDirectory)({
        document,
        ownId: (0, exports.instanceId)(),
        local: await (0, exports.localBlocks)(),
        verification: federation.discovery.verification,
        peers,
        remoteGuilds,
        verifiedIds,
        listings,
    });
    const instances = result.instances.map((instance) => ({
        id: instance.id,
        name: instance.name,
        description: instance.description,
        icon_url: (0, exports.proxiedImage)(instance.icon_url),
        url: instance.url,
        registration: instance.registration,
        state: instance.state,
    }));
    const instanceById = new Map(instances.map((instance) => [instance.id, instance]));
    const mediaOrigins = new Map([...(await (0, federationMedia_1.federatedInstances)()).values()].map((instance) => [instance.url, instance.id]));
    const cdn = (0, federationMedia_1.homeCdnBase)();
    const media = (value) => {
        if (!value)
            return null;
        const rewritten = cdn ? (0, util_1.rewriteMediaUrl)(value, mediaOrigins, cdn) : value;
        return rewritten === value ? (0, exports.proxiedImage)(value) : rewritten;
    };
    const createdAt = (id) => {
        const time = (0, util_1.snowflakeTime)(id);
        return time == null ? null : new Date(time).toISOString();
    };
    const welcomeOf = (welcome) => welcome ? { description: welcome.description, channels: welcome.channels.map((channel) => ({ ...channel, emoji_url: media(channel.emoji_url) })) } : null;
    const fromInstance = new Map(remoteGuilds.map((guild) => [guild.id, guild]));
    const registryListed = new Set(document.discovery.map((guild) => guild.id));
    const guilds = result.guilds.map((guild) => {
        const own = fromInstance.get(guild.id);
        const instance = instanceById.get(guild.instance);
        return {
            id: guild.id,
            instance: guild.instance,
            instance_name: instance?.name ?? guild.instance,
            instance_icon_url: instance?.icon_url ?? null,
            name: guild.name,
            description: guild.description,
            icon_url: media(guild.icon_url),
            splash_url: media(own?.splash_url ?? guild.splash_url),
            member_count: own?.member_count ?? guild.member_count,
            presence_count: own?.presence_count ?? null,
            keywords: guild.keywords ?? own?.keywords ?? [],
            category_ids: guild.category_ids ?? own?.category_ids ?? [],
            active_at: own?.active_at ?? null,
            created_at: createdAt(guild.id),
            verified: registryListed.has(guild.id),
            invite_url: guild.invite_url,
            welcome: welcomeOf(own?.welcome ?? guild.welcome),
            rules: own?.rules ?? guild.rules ?? null,
        };
    });
    const index = new util_1.RemoteDiscoveryIndex(guilds);
    const counts = index.instanceCounts();
    return {
        available: true,
        verification: federation.discovery.verification,
        instances: instances.map((instance) => ({ ...instance, guild_count: counts.get(instance.id) ?? 0 })),
        guilds,
        index,
    };
};
exports.directory = directory;
let directoryCache = null;
const invalidateDirectory = () => {
    directoryCache = null;
};
exports.invalidateDirectory = invalidateDirectory;
const cachedDirectory = () => {
    if (!directoryCache || Date.now() - directoryCache.at > 30_000) {
        const value = (0, exports.directory)();
        directoryCache = { at: Date.now(), value };
        value.catch(exports.invalidateDirectory);
    }
    return directoryCache.value;
};
exports.cachedDirectory = cachedDirectory;
const searchDirectory = async (options) => {
    const found = await (0, exports.cachedDirectory)();
    if (!found.available)
        return found;
    const { total, entries, instanceCounts } = found.index.search(options);
    return {
        available: true,
        verification: found.verification,
        instances: found.instances,
        match_counts: instanceCounts,
        guilds: entries.map(({ welcome, rules, ...guild }) => ({ ...guild, has_welcome: !!welcome, rule_count: rules?.length ?? 0 })),
        total,
        offset: options.offset,
        limit: options.limit,
        sort: options.sort ?? "relevance",
        instance: options.instance ?? null,
    };
};
exports.searchDirectory = searchDirectory;
const directoryGuild = async (id) => {
    const found = await (0, exports.cachedDirectory)();
    if (!found.available)
        return null;
    const guild = found.guilds.find((entry) => entry.id === id);
    if (!guild)
        return null;
    const instance = found.instances.find((entry) => entry.id === guild.instance);
    return {
        ...guild,
        instance_description: instance?.description ?? "",
        instance_url: instance?.url ?? null,
        instance_registration: instance?.registration ?? null,
    };
};
exports.directoryGuild = directoryGuild;
const remoteDiscoveryCandidates = async () => {
    const document = await (0, exports.liveDocument)();
    if (!document)
        return [];
    const { remoteGuilds } = await peerDirectory(document);
    const blocks = (0, util_1.blockSets)(document, await (0, exports.localBlocks)());
    const verified = new Map((await database_1.FederationVerifiedGuild.find()).map((row) => [row.id, row]));
    return remoteGuilds.map((guild) => ({ ...guild, blocked: blocks.guild(guild.id), verified_at: verified.get(guild.id)?.verified_at ?? null }));
};
exports.remoteDiscoveryCandidates = remoteDiscoveryCandidates;
const permanentInvites = async (guildIds) => {
    if (!guildIds.length)
        return new Map();
    const invites = await database_1.Invite.find({ where: { guild_id: (0, typeorm_1.In)(guildIds), max_age: 0, max_uses: 0, temporary: false }, order: { created_at: "ASC" } });
    const byGuild = new Map();
    for (const invite of invites.sort((a, b) => Number(!!b.vanity_url) - Number(!!a.vanity_url)))
        if (!byGuild.has(invite.guild_id) && !(invite.flags & 1) && !invite.target_user_id)
            byGuild.set(invite.guild_id, invite.code);
    return byGuild;
};
const permanentInvite = async (guildId) => (await permanentInvites([guildId])).get(guildId) ?? null;
exports.permanentInvite = permanentInvite;
const guildIconUrl = (guild) => {
    const cdn = (util_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "");
    return guild.icon && cdn ? `${cdn}/icons/${guild.id}/${guild.icon}.${guild.icon.startsWith("a_") ? "gif" : "png"}?size=128` : null;
};
exports.guildIconUrl = guildIconUrl;
const ownDiscoveryGuilds = async () => {
    const url = (0, exports.instanceUrl)();
    const id = (0, exports.instanceId)();
    if (!url || !id)
        return [];
    const guilds = await database_1.Guild.find({
        where: { global_discovery: true, global_discovery_hidden: false, global_discovery_verified: true },
        select: {
            id: true,
            name: true,
            description: true,
            icon: true,
            splash: true,
            discovery_splash: true,
            banner: true,
            welcome_screen: true,
            member_verification: true,
            features: true,
            member_count: true,
            primary_category_id: true,
            discovery_metadata: true,
        },
        order: { member_count: "DESC" },
        take: 500,
    });
    const ids = guilds.map((guild) => guild.id);
    const [invites, online, activity, welcomes] = await Promise.all([permanentInvites(ids), database_1.Guild.countOnlineMembersIn(ids), lastActivity(ids), welcomeScreens(guilds)]);
    const document = await (0, exports.currentDocument)();
    const blocks = (0, util_1.blockSets)(document, await (0, exports.localBlocks)());
    return guilds.flatMap((guild) => {
        const code = invites.get(guild.id);
        const canonical = (0, util_1.canonicalId)(guild.id, id);
        if (!code || blocks.guild(canonical))
            return [];
        return [
            {
                id: canonical,
                name: guild.name,
                description: guild.description ?? "",
                icon_url: (0, exports.guildIconUrl)(guild),
                member_count: guild.member_count ?? 0,
                presence_count: Math.min(online.get(guild.id) ?? 0, guild.member_count ?? 0),
                keywords: (0, util_1.discoveryKeywords)(guild.discovery_metadata?.keywords ?? []),
                category_ids: (0, util_1.discoveryCategoryIds)([...(guild.primary_category_id != null ? [guild.primary_category_id] : []), ...(guild.discovery_metadata?.category_ids ?? [])]),
                active_at: activity.get(guild.id) ?? null,
                splash_url: (0, exports.guildSplashUrl)(guild),
                welcome: welcomes.get(guild.id) ?? null,
                rules: guild.features?.includes("MEMBER_VERIFICATION_GATE_ENABLED")
                    ? (0, util_1.cleanDiscoveryRules)(guild.member_verification?.form_fields?.find((field) => field.field_type === "TERMS")?.values)
                    : null,
                invite_url: `${url}/invite/${code}`,
            },
        ];
    });
};
exports.ownDiscoveryGuilds = ownDiscoveryGuilds;
const guildSplashUrl = (guild) => {
    const cdn = (util_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "");
    const [folder, hash] = guild.discovery_splash
        ? ["discovery-splashes", guild.discovery_splash]
        : guild.splash
            ? ["splashes", guild.splash]
            : guild.banner
                ? ["banners", guild.banner]
                : [null, null];
    return folder && hash && cdn ? `${cdn}/${folder}/${guild.id}/${hash}.${hash.startsWith("a_") ? "gif" : "png"}?size=640` : null;
};
exports.guildSplashUrl = guildSplashUrl;
const welcomeScreens = async (guilds) => {
    const screens = new Map();
    const enabled = guilds.filter((guild) => guild.welcome_screen?.enabled);
    const channelIds = enabled.flatMap((guild) => (guild.welcome_screen.welcome_channels ?? []).slice(0, util_1.MAX_WELCOME_CHANNELS).map((channel) => channel.channel_id));
    const channels = channelIds.length ? await database_1.Channel.find({ where: { id: (0, typeorm_1.In)(channelIds) }, select: { id: true, name: true, guild_id: true } }) : [];
    const names = new Map(channels.map((channel) => [channel.id, channel]));
    const cdn = (util_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "");
    for (const guild of enabled) {
        const welcome = (0, util_1.cleanDiscoveryWelcome)({
            description: guild.welcome_screen.description,
            channels: (guild.welcome_screen.welcome_channels ?? []).flatMap((entry) => {
                const channel = names.get(entry.channel_id);
                if (!channel || channel.guild_id !== guild.id)
                    return [];
                return [
                    {
                        name: channel.name,
                        description: entry.description,
                        emoji_name: entry.emoji_name,
                        emoji_url: entry.emoji_id && cdn ? `${cdn}/emojis/${entry.emoji_id}.webp?size=48` : null,
                    },
                ];
            }),
        });
        if (welcome)
            screens.set(guild.id, welcome);
    }
    return screens;
};
const lastActivity = async (guildIds) => {
    const activity = new Map();
    if (!guildIds.length)
        return activity;
    const rows = await database_1.Guild.query(`SELECT guild_id, MAX(last_message_id) AS last FROM channels WHERE ${(0, Sql_1.sqlArrayIncludes)("guild_id", "$1")} AND last_message_id IS NOT NULL GROUP BY guild_id`, [guildIds]);
    for (const row of rows) {
        if (row.last == null)
            continue;
        const hour = 60 * 60 * 1000;
        activity.set(String(row.guild_id), new Date(Math.floor(util_1.Snowflake.deconstruct(String(row.last)).timestamp / hour) * hour).toISOString());
    }
    return activity;
};
let signedListCache = null;
const signedDiscoveryList = async () => {
    const id = (0, exports.instanceId)();
    if (!id || !util_1.FederationKey.ready)
        return null;
    if (!signedListCache || signedListCache.id !== id || Date.now() - signedListCache.at > 60_000) {
        const value = (0, exports.ownDiscoveryGuilds)().then((guilds) => (0, util_1.signEnvelope)({ instance: id, issued_at: new Date().toISOString(), guilds }, util_1.FederationKey.privateKey, id));
        signedListCache = { at: Date.now(), id, value };
        value.catch(() => {
            signedListCache = null;
        });
    }
    return signedListCache.value;
};
exports.signedDiscoveryList = signedDiscoveryList;
const invalidateSignedDiscoveryList = () => {
    signedListCache = null;
};
exports.invalidateSignedDiscoveryList = invalidateSignedDiscoveryList;
const ensurePermanentInvite = async (guild) => {
    const existing = (await permanentInvites([guild.id])).get(guild.id);
    if (existing)
        return existing;
    const channels = await database_1.Channel.find({ where: { guild_id: guild.id, type: (0, typeorm_1.In)([schemas_1.ChannelType.GUILD_TEXT, schemas_1.ChannelType.GUILD_NEWS]) }, select: { id: true }, order: { id: "ASC" } });
    const channel = channels.find((candidate) => candidate.id === guild.system_channel_id) ?? channels[0];
    if (!channel)
        return null;
    const invite = await database_1.Invite.create({
        code: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 8),
        temporary: false,
        uses: 0,
        max_uses: 0,
        max_age: 0,
        created_at: new Date(),
        guild_id: guild.id,
        channel_id: channel.id,
        inviter_id: guild.owner_id,
        flags: 0,
    }).save();
    return invite.code;
};
exports.ensurePermanentInvite = ensurePermanentInvite;
const guildRegistryStatus = (document, canonical, local) => {
    if (!document)
        return "unknown";
    if ((0, util_1.blockSets)(document, local).guild(canonical))
        return "blocked";
    return document.discovery.some((entry) => entry.id === canonical) ? "verified" : "pending";
};
exports.guildRegistryStatus = guildRegistryStatus;
const federationStatus = async () => {
    const state = await (0, exports.loadState)();
    const document = await (0, exports.currentDocument)(state);
    return {
        sequence: state.sequence == null ? null : Number(state.sequence),
        issued_at: state.issued_at,
        expires_at: state.expires_at,
        accepted_at: state.accepted_at,
        last_fetch_at: state.last_fetch_at,
        last_error: state.last_error,
        live: (0, util_1.isDocumentLive)(document),
        min_protocol: document?.min_protocol ?? null,
        announce: { at: state.announced_at, status: state.announce_status, error: state.announce_error },
    };
};
exports.federationStatus = federationStatus;
async function runFederationCycle() {
    if (stopping || !util_1.Config.get().federation.enabled)
        return;
    util_1.FederationKey.restore();
    await (0, exports.refreshRegistry)();
    const state = await (0, exports.loadState)();
    if (util_1.Config.get().federation.announce && (!state.announced_at || Date.now() - state.announced_at.getTime() >= ANNOUNCE_INTERVAL))
        await (0, exports.announce)();
    if ((0, federationMoves_1.ownMoveStatements)().length && Date.now() - movesAnnouncedAt >= ANNOUNCE_INTERVAL) {
        movesAnnouncedAt = Date.now();
        await (0, federationMoves_1.announceOwnMoves)().catch((error) => console.warn("[Federation] Could not send the move statements:", error.message));
    }
}
function startFederation() {
    if (timer || stopping)
        return;
    const run = () => (0, database_1.withJobLease)("federation-registry", runFederationCycle, FETCH_INTERVAL - 30_000).catch((error) => console.error("[Federation] Registry cycle failed:", error));
    void (0, federationMoves_1.refreshAliases)()
        .then(() => (0, federationMoves_1.prepareOwnMoves)())
        .catch((error) => console.error("[Federation] Could not load instance moves:", error));
    initial = setTimeout(() => {
        if (stopping || !util_1.Config.get().federation.enabled)
            return;
        (0, database_1.withJobLease)("federation-startup", () => (0, exports.refreshRegistry)()
            .then(() => (0, federationMoves_1.resumeMoves)())
            .then(() => {
            movesAnnouncedAt = Date.now();
            return (0, federationMoves_1.announceOwnMoves)();
        })
            .then(() => (util_1.Config.get().federation.announce ? (0, exports.announce)() : undefined))).catch((error) => console.error("[Federation] Startup sync failed:", error));
    }, 10_000);
    timer = setInterval(run, FETCH_INTERVAL);
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearTimeout(initial);
        clearInterval(timer);
        await Promise.allSettled([refreshing, announcing].filter(Boolean));
    });
}
//# sourceMappingURL=federation.js.map