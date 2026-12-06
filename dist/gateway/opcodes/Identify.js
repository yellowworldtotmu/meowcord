"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onIdentify = onIdentify;
const Sql_1 = require("@spacebar/database/Sql");
const typeorm_1 = require("typeorm");
const discord_protos_1 = require("discord-protos");
const gateway_1 = require("@spacebar/gateway");
const PendingConnections_1 = require("../util/PendingConnections");
const extensions_1 = require("@spacebar/extensions");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const instanceOf_1 = require("./instanceOf");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const Connection_1 = require("../events/Connection");
const GatewayIntents_1 = require("../util/GatewayIntents");
// TODO: user sharding
// TODO: check privileged intents, if defined in the config
const SettableStatuses = ["online", "idle", "dnd", "invisible"];
const JOINED_THREAD_BATCH = 1000;
async function onIdentify(data) {
    const totalSw = extensions_1.Stopwatch.startNew();
    const taskSw = extensions_1.Stopwatch.startNew();
    const gatewayShardName = process.env.WORKER_NAME ?? `sb-gateway`;
    if (this.user_id) {
        // we've already identified
        return this.close(gateway_1.CLOSECODES.Already_authenticated);
    }
    // Check payload matches schema
    instanceOf_1.check.call(this, schemas_1.IdentifySchema, data.d);
    const identify = data.d;
    this.capabilities = new gateway_1.Capabilities(identify.capabilities || 0);
    const prioritizedReady = this.capabilities.has(gateway_1.Capabilities.FLAGS.PRIORITIZED_READY_PAYLOAD);
    this.large_threshold = identify.large_threshold || 250;
    const parseAndValidateTime = taskSw.getElapsedAndReset();
    const { result: tokenData, elapsed: checkTokenTime } = await (0, extensions_1.timePromise)(() => (0, util_1.checkToken)(identify.token, {
        // relations: {"relationships", "relationships.to", "settings"],
        // select: [...PrivateUserProjection, "relationships", "rights"],
        select: [...schemas_1.PrivateUserProjection, "rights"],
    }));
    if (this.readyState !== this.OPEN)
        return;
    this.accessToken = identify.token;
    taskSw.reset(); // don't include checkToken time...
    const user = tokenData.user;
    if (!user) {
        console.log(`[Gateway/${this.ipAddress}] Failed to identify user`);
        return this.close(gateway_1.CLOSECODES.Authentication_failed);
    }
    const { enabled, identify: identifyLimit } = util_1.Config.get().limits.rate;
    if (enabled && !(await (0, util_1.effectiveRights)(user.id, user.rights)).has("BYPASS_RATE_LIMITS")) {
        const max = user.bot ? (identifyLimit.bot ?? identifyLimit.count) : identifyLimit.count;
        const limit = await database_1.RateLimit.hit(`${user.id}:identify`, user.id, max, identifyLimit.window);
        if (limit.hits > max) {
            console.log(`[Gateway/${user.id}] identify rate limited (${limit.hits} in ${identifyLimit.window}s)`);
            await (0, gateway_1.Send)(this, { op: gateway_1.OPCODES.Invalid_Session, d: false });
            return this.close(gateway_1.CLOSECODES.Rate_limited, "You are identifying too fast.");
        }
        if (this.readyState !== this.OPEN)
            return;
    }
    this.user_id = user.id;
    this.session = tokenData.session;
    const userQueryTime = taskSw.getElapsedAndReset();
    // Check intents
    if (identify.intents == null)
        identify.intents = user.bot ? 0n : 30064771071n;
    this.intents = new util_1.Intents(identify.intents);
    if (user.bot) {
        const [application, guildCount] = await Promise.all([database_1.Application.findOne({ where: { id: user.id }, select: { flags: true } }), database_1.Member.count({ where: { id: user.id } })]);
        if (!(0, GatewayIntents_1.botIntentsAllowed)(this.intents, application?.flags ?? 0, guildCount))
            return this.close(gateway_1.CLOSECODES.Disallowed_intent);
        if (this.readyState !== this.OPEN)
            return;
    }
    // TODO: actually do intent things.
    // Validate sharding
    if (identify.shard) {
        this.shard_id = identify.shard[0];
        this.shard_count = identify.shard[1];
        if (this.shard_count == null || this.shard_id == null || this.shard_id >= this.shard_count || this.shard_id < 0 || this.shard_count <= 0) {
            // TODO: why do we even care about this right now?
            console.log(`[Gateway/${this.user_id}] Invalid sharding from ${user.id}: ${identify.shard}`);
            return this.close(gateway_1.CLOSECODES.Invalid_shard);
        }
    }
    const validateIntentsAndShardingTime = taskSw.getElapsedAndReset();
    // Generate a new gateway session if needed (id is already made, just save it in db )
    const { session, isNewSession } = tokenData.session
        ? { session: tokenData.session, isNewSession: false }
        : {
            session: database_1.Session.create({
                user_id: this.user_id,
                session_id: this.session_id,
                status: "offline", // ??? why wasnt this required before
            }),
            isNewSession: true,
        };
    if (isNewSession)
        console.warn("[Identify/WARN] Created new session", session.session_id, "for user", tokenData.user.id, `(${tokenData.user.tag})! - Access token version`, tokenData.tokenVersion, "- Access token session ID:", tokenData.decoded.did ?? "(undefined)");
    if (tokenData.tokenVersion < util_1.CurrentTokenFormatVersion)
        console.warn("[Identify/WARN] Access token version", tokenData.tokenVersion, "used by user", tokenData.user.id, `(${tokenData.user.tag})! - Client`, this.capabilities.has(gateway_1.Capabilities.FLAGS.AUTH_TOKEN_REFRESH) ? "did" : "did not", "opt for token refresh.");
    this.session_id = (0, gateway_1.genSessionId)();
    this.session = session;
    this.pendingDispatches = [];
    this.isBot = !!user.bot;
    const listenerPromise = gateway_1.setupListener.call(this);
    // this.session.status = identify.presence?.status || "online";
    this.session.last_seen = new Date();
    this.session.client_info ??= {};
    // noinspection SuspiciousTypeOfGuard - typeorm being weird
    if (typeof this.session.client_info === "string")
        this.session.client_info = JSON.parse(this.session.client_info);
    // noinspection SuspiciousTypeOfGuard - typeorm being weird
    if (typeof this.session.last_seen_location_info === "string")
        this.session.last_seen_location_info = JSON.parse(this.session.last_seen_location_info);
    this.session.client_info.platform = (0, util_1.getClientPlatform)(identify.properties);
    this.session.client_info.browser = (0, UserFieldCaps_1.clampText)(identify.properties?.browser || identify.properties?.$browser || identify.properties?.device || identify.properties?.$device, UserFieldCaps_1.UserFieldCaps.clientInfo);
    this.session.client_info.os = (0, UserFieldCaps_1.clampText)(identify.properties?.os || identify.properties?.$os, UserFieldCaps_1.UserFieldCaps.clientInfo);
    if (this.ipAddress && this.ipAddress !== this.session.last_seen_ip) {
        this.session.last_seen_ip = this.ipAddress;
        await this.session.updateIpInfo();
    }
    const createSessionTime = taskSw.getElapsedAndReset();
    // Get from database:
    // * the users read states
    // * guild members for this user
    // * recipients ( dm channels )
    // * the bot application, if it exists
    const [{ result: sessions, elapsed: sessionQueryTime }, { result: relationships, elapsed: relationshipQueryTime }, { result: settings, elapsed: settingsQueryTime }, { result: settingsProtos, elapsed: settingsProtosQueryTime }, { result: application, elapsed: applicationQueryTime }, { result: read_states, elapsed: read_statesQueryTime }, { result: members, elapsed: membersQueryTime }, { result: recipients, elapsed: recipientsQueryTime },] = await Promise.all([
        (0, extensions_1.timePromise)(() => (0, util_1.getConnectedSessions)(this.user_id).then((x) => x.filter((s) => s.session_id !== session.session_id))),
        (0, extensions_1.timePromise)(() => database_1.Relationship.find({
            where: { from_id: this.user_id },
            relations: { to: true },
        })),
        (0, extensions_1.timePromise)(() => database_1.UserSettings.getOrDefault(this.user_id)),
        (0, extensions_1.timePromise)(() => database_1.UserSettingsProtos.findOne({
            where: { user_id: this.user_id },
        })),
        (0, extensions_1.timePromise)(() => database_1.Application.findOne({
            where: { id: this.user_id },
            select: { id: true, flags: true },
        })),
        (0, extensions_1.timePromise)(() => database_1.ReadState.find({
            where: { user_id: this.user_id },
            select: {
                id: true,
                channel_id: true,
                last_message_id: true,
                last_pin_timestamp: true,
                mention_count: true,
            },
        })),
        (0, extensions_1.timePromise)(async () => {
            const members = await database_1.Member.find({
                where: { id: this.user_id },
                select: util_1.OrmUtils.keysToObject(["index", ...database_1.MemberPrivateProjection.filter((key) => !["guild", "roles", "user"].includes(key))]),
                order: { index: "ASC" },
            });
            if (!members.length)
                return members;
            const memberRoles = await database_1.Member.query(`SELECT "index", ${(0, Sql_1.sqlArrayAggregate)("CAST(role_id AS text)")} AS roles FROM member_roles WHERE ${(0, Sql_1.sqlArrayIncludes)('"index"', "$1")} GROUP BY "index"`, [members.map((m) => m.index)]);
            const rolesByIndex = new Map(memberRoles.map((row) => [String(row.index), row.roles]));
            for (const member of members)
                member.roles = (rolesByIndex.get(String(member.index)) ?? []).map((id) => ({ id }));
            return members;
        }),
        (0, extensions_1.timePromise)(() => database_1.Recipient.find({
            where: { user_id: this.user_id, closed: false },
            relations: { channel: { recipients: { user: true } } },
            select: {
                id: true,
                message_request_timestamp: true,
                blocked_user_warning_dismissed: true,
                channel: {
                    id: true,
                    flags: true,
                    // is_spam: true,	// TODO
                    last_message_id: true,
                    last_pin_timestamp: true,
                    type: true,
                    icon: true,
                    name: true,
                    owner_id: true,
                    recipients: {
                        // we don't actually need this ID or any other information about the recipient info,
                        // but typeorm does not select anything from the users relation of recipients unless we select
                        // at least one column.
                        id: true,
                        // We only want public user data for each dm channel
                        user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
                    },
                },
            },
        })),
    ]);
    user.relationships = relationships;
    user.settings = settings;
    const userMetaQueryTime = taskSw.getElapsedAndReset();
    const statusSettings = settingsProtos?.userSettings?.status;
    const requestedStatus = identify.presence?.status;
    const savedStatus = statusSettings?.status?.value || settings?.status;
    this.session.status = (requestedStatus && SettableStatuses.includes(requestedStatus) ? requestedStatus : savedStatus && SettableStatuses.includes(savedStatus) ? savedStatus : "online");
    const customStatus = statusSettings?.customStatus;
    const customStatusActive = customStatus && (customStatus.text || customStatus.emojiName) && (!Number(customStatus.expiresAtMs) || Number(customStatus.expiresAtMs) > Date.now());
    this.session.activities =
        (identify.presence?.activities ? (0, util_1.sanitizeActivities)(identify.presence.activities) : undefined) ??
            (customStatusActive
                ? [
                    {
                        name: "Custom Status",
                        type: 4,
                        state: customStatus.text || undefined,
                        emoji: customStatus.emojiName
                            ? {
                                name: customStatus.emojiName,
                                id: Number(customStatus.emojiId) ? String(customStatus.emojiId) : undefined,
                                animated: false,
                            }
                            : undefined,
                    },
                ]
                : []);
    this.session.client_status = this.session.status === "invisible" ? {} : { [this.session.client_info.platform]: this.session.status };
    const sessionSavePromise = (0, extensions_1.timePromise)(() => (isNewSession ? database_1.Session.insert(this.session) : database_1.Session.update({ session_id: this.session.session_id }, this.session)));
    const friendPresenceUserIds = [...new Set(relationships.filter((relationship) => relationship.type === schemas_1.RelationshipType.FRIEND).map((relationship) => relationship.to_id))];
    const memberGuildIds = members.map((m) => m.guild_id);
    const affinityUsers = new Map();
    for (const relationship of relationships)
        if (relationship.type === schemas_1.RelationshipType.FRIEND && relationship.to)
            affinityUsers.set(relationship.to_id, relationship.to);
    for (const { channel } of recipients)
        for (const recipient of channel.recipients ?? [])
            if (recipient.user?.id && recipient.user.id !== this.user_id)
                affinityUsers.set(recipient.user.id, recipient.user);
    const affinityUserIds = [...new Set([...friendPresenceUserIds, ...affinityUsers.keys()])];
    const friendPresencePromise = (0, extensions_1.timePromise)(() => (0, util_1.getUserPresences)(affinityUserIds));
    const guildPresencePromise = (async () => {
        if (!memberGuildIds.length || (!user.bot && !affinityUserIds.length) || (user.bot && !this.intents.has(util_1.Intents.FLAGS.GUILD_PRESENCES)))
            return {
                guildPresenceMembers: [],
                guildPresenceMap: new Map(),
                guildPresenceUsers: [],
            };
        const onlineSessions = await database_1.Session.createQueryBuilder("session")
            .select("session.user_id", "user_id")
            .distinct(true)
            .where(user.bot ? "session.user_id IN (SELECT m.id FROM members m WHERE m.guild_id IN (:...guildIds))" : "session.user_id IN (:...affinityUserIds)", user.bot ? { guildIds: memberGuildIds } : { affinityUserIds })
            .andWhere("session.status NOT IN ('offline', 'invisible')")
            .andWhere("session.is_admin_session = false")
            .andWhere("session.user_id != :self", { self: this.user_id })
            .andWhere("session.last_seen > :since", {
            since: new Date(Date.now() - util_1.PRESENCE_STALE_AFTER_MS),
        })
            .limit(1000)
            .getRawMany();
        const onlineUserIds = onlineSessions.map((x) => x.user_id);
        const [guildPresenceMembers, guildPresenceMap, guildPresenceUsers] = await Promise.all([
            onlineUserIds.length
                ? database_1.Member.query(`SELECT ${schemas_1.PublicMemberProjection.filter((x) => x !== "roles")
                    .map((x) => `m."${x}"`)
                    .join(", ")}, ${(0, Sql_1.sqlArrayAggregate)("CAST(mr.role_id AS text)", "mr.role_id IS NOT NULL AND mr.role_id <> m.guild_id")} AS roles
                       FROM members m LEFT JOIN member_roles mr ON mr."index" = m."index"
                       WHERE ${(0, Sql_1.sqlArrayIncludes)("m.id", "$1")} AND ${(0, Sql_1.sqlArrayIncludes)("m.guild_id", "$2")}
                       GROUP BY m."index"`, [onlineUserIds, memberGuildIds])
                : Promise.resolve([]),
            (0, util_1.getUserPresences)(onlineUserIds),
            onlineUserIds.length
                ? database_1.User.find({
                    where: { id: (0, typeorm_1.In)(onlineUserIds) },
                    select: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
                })
                : Promise.resolve([]),
        ]);
        return { guildPresenceMembers, guildPresenceMap, guildPresenceUsers };
    })();
    const threadMembersQuery = (0, extensions_1.timePromise)(() => database_1.ThreadMember.find({
        where: { member_idx: (0, typeorm_1.In)(members.map(({ index }) => index)) },
    }));
    // select relations
    const [{ result: memberGuilds, elapsed: queryGuildsTime }, { result: guildCache, elapsed: guildCacheTime }, { result: memberGuildVoiceStates, elapsed: queryGuildVoiceStatesTime }, { result: threadMembers, elapsed: threadMemberTime }, { result: allThreadsRaw, elapsed: queryThreadsTime }, stageInstances, scheduledEvents,] = await Promise.all([
        (0, extensions_1.timePromise)(() => database_1.Guild.find({
            where: { id: (0, typeorm_1.In)(memberGuildIds) },
            select: Object.fromEntries((0, database_1.getDatabase)()
                .getMetadata(database_1.Guild)
                .columns.map((x) => [x.propertyName, true])),
        })),
        (0, extensions_1.timePromise)(() => (0, gateway_1.getGuildCache)(memberGuildIds)),
        (0, extensions_1.timePromise)(() => database_1.VoiceState.find({
            where: { guild_id: (0, typeorm_1.In)(memberGuildIds) },
            order: { guild_id: "ASC" },
        })),
        threadMembersQuery,
        (0, extensions_1.timePromise)(async () => {
            const threadIds = [...new Set((await threadMembersQuery).result.map(({ id }) => id))];
            const threads = [];
            for (let i = 0; i < threadIds.length; i += JOINED_THREAD_BATCH)
                threads.push(...(await database_1.Channel.find({
                    where: {
                        id: (0, typeorm_1.In)(threadIds.slice(i, i + JOINED_THREAD_BATCH)),
                        type: (0, typeorm_1.In)([schemas_1.ChannelType.GUILD_NEWS_THREAD, schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD]),
                        guild_id: (0, typeorm_1.In)(memberGuildIds),
                    },
                })));
            return threads;
        }),
        memberGuildIds.length ? database_1.StageInstance.find({ where: { guild_id: (0, typeorm_1.In)(memberGuildIds) } }) : [],
        database_1.ScheduledEvents.forGuilds(memberGuildIds),
    ]);
    const [{ elapsed: sessionSaveTime }, { result: friendPresenceMap, elapsed: friendPresenceSessionsQueryTime }, { guildPresenceMembers, guildPresenceMap, guildPresenceUsers }] = await Promise.all([sessionSavePromise, friendPresencePromise, guildPresencePromise]);
    const { result: friendPresences, elapsed: generateFriendPresencesTime } = (0, extensions_1.timeFunction)(() => affinityUserIds
        .filter((id) => affinityUsers.has(id) && friendPresenceMap.has(id))
        .map((id) => ({
        user: affinityUsers.get(id).toPublicUser(),
        ...friendPresenceMap.get(id),
    })));
    const guildPresenceMembersByGuild = (0, extensions_1.arrayGroupBy)(guildPresenceMembers, (m) => m.guild_id);
    const stageInstancesByGuild = (0, extensions_1.arrayGroupBy)(stageInstances, (i) => i.guild_id);
    const scheduledEventCounts = await database_1.ScheduledEvents.userCounts(scheduledEvents.map((e) => e.id));
    const scheduledEventsByGuild = (0, extensions_1.arrayGroupBy)(scheduledEvents, (e) => e.guild_id);
    const threadMemberMap = new Map(threadMembers.map((member) => [member.id, member]));
    const allThreads = allThreadsRaw.filter(({ id, thread_metadata }) => thread_metadata?.archived === false && threadMemberMap.has(id));
    const { result: voiceStatesByGuild, elapsed: groupVoiceStatesTime } = (0, extensions_1.timeFunction)(() => (0, extensions_1.arrayGroupBy)(memberGuildVoiceStates, (v) => v.guild_id));
    const { result: threadsByGuild, elapsed: groupThreadsTime } = (0, extensions_1.timeFunction)(() => (0, extensions_1.arrayGroupBy)(allThreads, (t) => t.guild_id));
    const queryGuildVoiceStatesTimeTotal = new extensions_1.ElapsedTime(queryGuildVoiceStatesTime.totalNanoseconds + groupVoiceStatesTime.totalNanoseconds);
    const queryThreadsTimeTotal = new extensions_1.ElapsedTime(queryThreadsTime.totalNanoseconds + groupThreadsTime.totalNanoseconds);
    const guildMap = new Map(memberGuilds.map((g) => [g.id, g]));
    const mergeMemberGuildsTrace = {
        micros: 0,
        calls: [],
    };
    members.forEach((m) => {
        const sw = extensions_1.Stopwatch.startNew();
        const totalSw = extensions_1.Stopwatch.startNew();
        const trace = {
            micros: 0,
            calls: [],
        };
        const g = guildMap.get(m.guild_id);
        if (g) {
            m.guild = g;
            trace.calls.push("findGuild", { micros: sw.getElapsedAndReset().totalMicroseconds });
            const cached = guildCache.get(m.guild_id);
            g.emojis = cached?.emojis ?? [];
            g.roles = cached?.roles ?? [];
            g.stickers = cached?.stickers ?? [];
            trace.calls.push(`getCachedGuild(${cached?.channels.length ?? 0}/${g.roles.length}/${g.emojis.length}/${g.stickers.length})`, {
                micros: sw.getElapsedAndReset().totalMicroseconds,
            });
            g.voice_states = voiceStatesByGuild.get(m.guild_id) ?? [];
            trace.calls.push(`getVoiceStates(${g.voice_states.length}/${memberGuildVoiceStates.length})`, { micros: sw.getElapsedAndReset().totalMicroseconds });
            trace.micros = totalSw.elapsed().totalMicroseconds;
            mergeMemberGuildsTrace.calls.push(`guild_${m.guild_id}`, trace);
        }
        else {
            console.error(`[Gateway/${this.user_id}] Member ${m.id} has invalid guild_id ${m.guild_id}`);
            mergeMemberGuildsTrace.calls.push(`guild_~~${m.guild_id}~~`, trace);
        }
    });
    for (const call of mergeMemberGuildsTrace.calls) {
        if (typeof call !== "string")
            mergeMemberGuildsTrace.micros += call.micros;
    }
    const guildRelationQueryTime = taskSw.getElapsedAndReset();
    // We forgot to migrate user settings from the JSON column of `users`
    // to the `user_settings` table theyre in now,
    // so for instances that migrated, users may not have a `user_settings` row.
    let createUserSettingsTime;
    if (!user.settings) {
        user.settings = await database_1.UserSettings.getOrDefault(user.id);
        createUserSettingsTime = taskSw.getElapsedAndReset();
    }
    // Generate merged_members
    const merged_members = members.map((x) => [
        {
            ...x,
            // filter out @everyone role
            roles: x.roles.filter((r) => r.id !== x.guild.id).map((x) => x.id),
            // add back user, which we don't fetch from db
            // TODO: For guild profiles, this may need to be changed.
            // TODO: The only field required in the user prop is `id`,
            // but our types are annoying so I didn't bother.
            user: user.toPublicUser(),
            guild: {
                id: x.guild.id,
            },
            settings: undefined,
        },
    ]);
    const mergedMembersTime = taskSw.getElapsedAndReset();
    // Populated with guilds 'unavailable' currently
    // Just for bots
    //TODO get this a better type
    const pending_guilds = [];
    // Generate guilds list ( make them unavailable if user is bot )
    const guilds = members.map((member) => {
        member.guild.channels = (guildCache.get(member.guild_id)?.channels ?? [])
            /*
            //TODO maybe implement this correctly, by causing create and delete events for users who can newly view and not view the channels, along with doing these checks correctly, as they don't currently take into account that the owner of the guild is always able to view channels, with potentially other issues
            .filter((channel) => {
                const perms = Permissions.finalPermission({
                    user: {
                        id: member.id,
                        roles: member.roles.map((x) => x.id),
                    },
                    guild: member.guild,
                    channel,
                });

                return perms.has("VIEW_CHANNEL");
            })
            */
            .map((channel) => {
            channel.position = member.guild.channel_ordering.indexOf(channel.id);
            return channel;
        })
            .sort((a, b) => a.position - b.position);
        const threads = threadsByGuild.get(member.guild_id) ?? [];
        const channelsById = new Map(member.guild.channels.map((channel) => [channel.id, channel]));
        const canViewChannel = (channelId) => {
            if (!channelId)
                return true;
            const channel = channelsById.get(channelId);
            if (!channel)
                return false;
            return util_1.Permissions.finalPermission({
                user: { id: user.id, roles: member.roles.map((role) => role.id), communication_disabled_until: null, flags: 0 },
                guild: { id: member.guild.id, owner_id: member.guild.owner_id, roles: member.guild.roles },
                channel: { overwrites: channel.permission_overwrites ?? [] },
            }).has("VIEW_CHANNEL");
        };
        const guildjson = {
            ...member.guild.toJSON(),
            joined_at: member.joined_at,
            threads: threads.map((thread) => {
                const member = threadMemberMap.get(thread.id)?.toJSON();
                return {
                    ...thread.toJSON(),
                    member,
                };
            }),
            guild_scheduled_events: (scheduledEventsByGuild.get(member.guild_id) ?? [])
                .filter((e) => canViewChannel(e.channel_id))
                .map((e) => e.toJSON(scheduledEventCounts.get(e.id) ?? 0)),
            stage_instances: (stageInstancesByGuild.get(member.guild_id) ?? []).filter((i) => canViewChannel(i.channel_id)).map((i) => i.toJSON()),
            presences: prioritizedReady
                ? []
                : (guildPresenceMembersByGuild.get(member.guild_id) ?? [])
                    .filter((m) => guildPresenceMap.has(m.id))
                    .map((m) => ({ user: { id: m.id }, ...guildPresenceMap.get(m.id) })),
        };
        if (user.bot) {
            pending_guilds.push(guildjson);
            return { id: member.guild.id, unavailable: true };
        }
        return guildjson;
    });
    const generateGuildsListTime = taskSw.getElapsedAndReset();
    // Generate user_guild_settings
    const user_guild_settings_entries = members
        .filter((x) => (x.settings?.version ?? 0) > 0)
        .map((x) => (0, database_1.userGuildSettingsEntry)(x.settings, x.guild_id, x.guild?.default_message_notifications));
    const generateUserGuildSettingsTime = taskSw.getElapsedAndReset();
    // Populated with users from private channels, relationships.
    // Uses a set to dedupe for us.
    const users = new Map();
    const addUser = (value) => users.has(value.id) || users.set(value.id, value);
    // Generate dm channels from recipients list. Append recipients to `users` list
    const channels = recipients
        .filter(({ channel }) => channel.isDm())
        .map((r) => {
        // TODO: fix the types of Recipient
        // Their channels are only ever private (I think) and thus are always DM channels
        const channel = r.channel;
        // Remove ourself from the list of other users in dm channel
        channel.recipients = channel.recipients.filter((recipient) => recipient.user.id !== this.user_id);
        let channelUsers = channel.recipients?.map((recipient) => recipient.user.toPublicUser());
        if (channelUsers && channelUsers.length > 0)
            channelUsers.forEach(addUser);
        // HACK: insert self into recipients for DMs with users that no longer exist
        else if (channel.type === schemas_1.ChannelType.DM) {
            const selfUser = user.toPublicUser();
            addUser(selfUser);
            channelUsers ??= [];
            channelUsers.push(selfUser);
        }
        return {
            id: channel.id,
            flags: channel.flags,
            last_message_id: channel.last_message_id,
            type: channel.type,
            recipients: channelUsers || [],
            icon: channel.icon,
            name: channel.name,
            is_spam: false, // TODO
            is_message_request: !!r.message_request_timestamp,
            is_message_request_timestamp: r.message_request_timestamp?.toISOString() ?? null,
            ...(channel.type === schemas_1.ChannelType.GROUP_DM && { blocked_user_warning_dismissed: !!r.blocked_user_warning_dismissed }),
            owner_id: channel.owner_id || undefined,
        };
    });
    const generateDmChannelsTime = taskSw.getElapsedAndReset();
    // From user relationships ( friends ), also append to `users` list
    user.relationships.forEach((x) => addUser(x.to.toPublicUser()));
    guildPresenceUsers.filter((x) => guildPresenceMap.has(x.id)).forEach((x) => addUser(x.toPublicUser()));
    const appendRelationshipsTime = taskSw.getElapsedAndReset();
    const allSessions = sessions.concat(this.session).map((x) => x.toPrivateGatewayDeviceInfo());
    const ownSessions = allSessions.map((x) => (x.session_id === session.session_id ? { ...x, session_id: this.session_id } : x));
    const findAndGenerateSessionReplaceTime = taskSw.getElapsedAndReset();
    const { elapsed: emitSessionsReplaceTime } = await (0, extensions_1.timePromise)(() => (0, util_1.emitEvent)({
        event: "SESSIONS_REPLACE",
        user_id: this.user_id,
        data: allSessions,
    }));
    taskSw.reset();
    // Build READY
    // const remapReadStateIdsTime = taskSw.getElapsedAndReset();
    const buildReadyTrace = {
        micros: 0,
        calls: [],
    };
    const { elapsed: remapReadStateIdsTime } = (0, extensions_1.timeFunction)(() => read_states.forEach((x) => {
        x.id = x.channel_id;
    }));
    buildReadyTrace.calls.push("remapReadStateIds", {
        micros: remapReadStateIdsTime.totalMicroseconds,
    });
    const { result: user_settings_proto, elapsed: serialiseUserSettingsProtoTime } = (0, extensions_1.timeFunction)(() => settingsProtos?.userSettings ? discord_protos_1.PreloadedUserSettings.toBase64(settingsProtos.userSettings) : undefined);
    buildReadyTrace.calls.push("serializeUserSettingsProto", {
        micros: serialiseUserSettingsProtoTime.totalMicroseconds,
    });
    const { result: user_settings_proto_json, elapsed: serialiseUserSettingsProtoJsonTime } = (0, extensions_1.timeFunction)(() => settingsProtos?.userSettings ? discord_protos_1.PreloadedUserSettings.toJson(settingsProtos.userSettings) : undefined);
    buildReadyTrace.calls.push("serializeUserSettingsProtoJson", {
        micros: serialiseUserSettingsProtoJsonTime.totalMicroseconds,
    });
    const clientGuildVersions = new Map(Object.entries((identify.client_state?.guild_versions ?? {}))
        .map(([id, version]) => [id, Number(version)])
        .filter(([id, version]) => memberGuildIds.includes(id) && Number.isFinite(version) && version >= Date.now() - util_1.GUILD_VERSION_HORIZON));
    const guildEntityDeletes = clientGuildVersions.size && this.capabilities.has(gateway_1.Capabilities.FLAGS.CLIENT_STATE_V2)
        ? (0, extensions_1.arrayGroupBy)((await (0, database_1.getDatabase)().query(`SELECT d.guild_id, d.entity_type, d.entity_id, d.version FROM guild_entity_deletes d
                       JOIN ${(0, Sql_1.sqlZipArrays)([
            { parameter: "$1", type: "bigint", name: "guild_id" },
            { parameter: "$2", type: "bigint", name: "version" },
        ]).replace(/AS t/, "AS v")} ON d.guild_id = v.guild_id AND d.version > v.version`, [[...clientGuildVersions.keys()], [...clientGuildVersions.values()]])), (entry) => `${entry.guild_id}`)
        : new Map();
    const { result: remappedGuilds, elapsed: remapGuildsTime } = (0, extensions_1.timeFunction)(() => this.capabilities.has(gateway_1.Capabilities.FLAGS.CLIENT_STATE_V2)
        ? guilds.map((x) => new util_1.ReadyGuildDTO(x, clientGuildVersions.has(x.id)
            ? {
                version: clientGuildVersions.get(x.id),
                deletes: guildEntityDeletes.get(x.id) ?? [],
            }
            : undefined).toJSON())
        : guilds);
    for (const guild of remappedGuilds) {
        const experiments = (0, util_1.getGuildExperiments)(guild.id);
        if (experiments)
            guild.experiments = experiments;
    }
    buildReadyTrace.calls.push(this.capabilities.has(gateway_1.Capabilities.FLAGS.CLIENT_STATE_V2) ? "remapGuilds" : "[NoOP] remapGuilds", { micros: remapGuildsTime.totalMicroseconds });
    const { result: remappedRelationships, elapsed: remapRelationshipsTime } = (0, extensions_1.timeFunction)(() => user.relationships.map((x) => x.toPublicRelationship()));
    buildReadyTrace.calls.push("remapRelationships", {
        micros: remapRelationshipsTime.totalMicroseconds,
    });
    buildReadyTrace.micros = buildReadyTrace.calls.reduce((a, b) => {
        if (typeof b === "string")
            return a;
        return a + b.micros;
    }, 0);
    const [authenticator_types, preferences, guild_join_requests] = await Promise.all([
        database_1.SecurityKey.authenticatorTypes(this.user_id),
        database_1.User.findOne({
            where: { id: this.user_id },
            select: { id: true, account_preferences: true, private_channel_settings: true },
        }),
        database_1.GuildJoinRequest.activeForUser(this.user_id),
    ]);
    // const d: ReadyEventData = {
    const { result: d, elapsed: buildReadyEventDataTime } = (0, extensions_1.timeFunction)(() => ({
        v: 9,
        application: application ? { id: application.id, flags: application.flags } : undefined,
        user: user.toPrivateUser(["rights"]),
        user_settings: user.settings?.toLegacy(settingsProtos?.userSettings),
        user_settings_proto,
        user_settings_proto_json,
        guilds: remappedGuilds,
        relationships: remappedRelationships,
        read_state: {
            entries: read_states,
            partial: false,
            version: 0, // TODO
        },
        user_guild_settings: {
            entries: preferences?.private_channel_settings
                ? [...user_guild_settings_entries, (0, database_1.userGuildSettingsEntry)(preferences.private_channel_settings, null)]
                : user_guild_settings_entries,
            partial: false,
            version: 0, // TODO
        },
        private_channels: channels,
        presences: prioritizedReady ? [] : friendPresences,
        session_id: this.session_id,
        country_code: this.session?.last_seen_location_info?.country_code ?? (user.settings?.locale?.split("-")[1] || "US").toUpperCase(),
        users: Array.from(users.values()),
        merged_members: merged_members,
        sessions: ownSessions,
        resume_gateway_url: this.resumeGatewayUrl ?? util_1.Config.get().gateway.endpointPublic,
        // lol hack whatever
        required_action: (0, util_1.requiredAction)(user) ?? undefined,
        consents: {
            personalization: {
                consented: !!preferences?.account_preferences?.consents?.personalization,
            },
        },
        experiments: (0, util_1.getUserExperiments)(this.user_id),
        guild_join_requests: guild_join_requests.map((request) => request.toJSON("self")),
        connected_accounts: [],
        guild_experiments: [],
        apex_experiments: (0, util_1.getApexExperiments)(this.user_id),
        geo_ordered_rtc_regions: [],
        api_code_version: 1,
        friend_suggestion_count: 0,
        analytics_token: "",
        tutorial: null,
        session_type: "normal", // TODO
        auth_session_id_hash: this.session.getDiscordDeviceInfo().id_hash,
        auth: { authenticator_types },
        notification_settings: {
            flags: preferences?.account_preferences?.notification_flags ?? 0,
        },
        game_relationships: [],
    }));
    if (this.capabilities.has(gateway_1.Capabilities.FLAGS.AUTH_TOKEN_REFRESH) && tokenData.tokenVersion != util_1.CurrentTokenFormatVersion) {
        d.auth_token = this.accessToken = (await (0, util_1.generateToken)(this.user_id, false, undefined, session));
    }
    // const buildReadyEventDataTime = taskSw.getElapsedAndReset();
    const _trace = [
        gatewayShardName,
        {
            micros: totalSw.elapsed().totalMicroseconds,
            calls: [],
        },
    ];
    const times = {
        parseAndValidateTime,
        checkTokenTime,
        userQueryTime,
        validateIntentsAndShardingTime,
        createSessionTime,
        userMetaQueryTime,
        queryGuildsTime,
        guildRelationQueryTime,
        createUserSettingsTime,
        friendPresenceSessionsQueryTime,
        mergedMembersTime,
        generateGuildsListTime,
        generateUserGuildSettingsTime,
        generateDmChannelsTime,
        generateFriendPresencesTime,
        appendRelationshipsTime,
        findAndGenerateSessionReplaceTime,
        emitSessionsReplaceTime,
        remapReadStateIdsTime,
        buildReadyEventDataTime,
        threadMemberTime,
    };
    for (const [key, value] of Object.entries(times)) {
        if (value) {
            const val = { micros: value.totalMicroseconds };
            _trace[1].calls.push(key, val);
            if (key === "userMetaQueryTime") {
                val.calls = [];
                for (const [subkey, subvalue] of Object.entries({
                    sessionSaveTime,
                    sessionQueryTime,
                    relationshipQueryTime,
                    friendPresenceSessionsQueryTime,
                    settingsQueryTime,
                    settingsProtosQueryTime,
                    applicationQueryTime,
                    read_statesQueryTime,
                    membersQueryTime,
                    recipientsQueryTime,
                })) {
                    if (subvalue) {
                        val.calls.push(subkey, {
                            micros: subvalue.totalMicroseconds,
                        });
                    }
                }
            }
            else if (key === "guildRelationQueryTime") {
                val.calls = [];
                for (const [subkey, subvalue] of Object.entries({
                    guildCacheTime,
                    queryGuildVoiceStatesTime: queryGuildVoiceStatesTimeTotal,
                    threadMemberTime,
                    queryThreadsTime: queryThreadsTimeTotal,
                })) {
                    if (subvalue) {
                        val.calls.push(subkey, {
                            micros: subvalue.totalMicroseconds,
                        });
                    }
                }
                val.calls.push("mergeMemberGuildsTrace", mergeMemberGuildsTrace);
            }
            else if (key === "buildReadyEventDataTime") {
                val.calls = ["readyDataSerializationTime", buildReadyTrace];
                val.micros += buildReadyTrace.micros;
            }
        }
    }
    _trace[1].calls.push("buildTraceTime", {
        micros: taskSw.elapsed().totalMicroseconds,
    });
    d._trace = [JSON.stringify(_trace)];
    await listenerPromise;
    if (this.readyState !== this.OPEN) {
        if (!Connection_1.openConnections.some((x) => x !== this && x.session?.session_id === session.session_id && x.user_id === this.user_id)) {
            await database_1.Session.update({ user_id: this.user_id, session_id: session.session_id }, { status: "offline", activities: [], client_status: {} });
            await (0, util_1.emitSessionsReplace)(this.user_id);
            await (0, util_1.broadcastPresence)(this.user_id);
        }
        return;
    }
    clearTimeout(this.readyTimeout);
    (0, PendingConnections_1.settlePendingConnection)(this);
    // Send READY
    await (0, gateway_1.Send)(this, {
        op: gateway_1.OPCODES.Dispatch,
        t: util_1.EVENTEnum.Ready,
        s: this.sequence++,
        d,
    });
    // If we're a bot user, send GUILD_CREATE for each unavailable guild
    // TODO: check if bot has permission to view some of these based on intents (i.e. GUILD_MEMBERS, GUILD_PRESENCES, GUILD_VOICE_STATES)
    await Promise.all(pending_guilds.map((x) => {
        //Even with the GUILD_MEMBERS intent, the bot always receives just itself as the guild members
        const botMemberObject = members.find((member) => member.guild_id === x.id);
        return (0, gateway_1.Send)(this, {
            op: gateway_1.OPCODES.Dispatch,
            t: util_1.EVENTEnum.GuildCreate,
            s: this.sequence++,
            d: {
                ...x,
                members: botMemberObject
                    ? [
                        {
                            ...botMemberObject.toPublicMember(),
                            user: user.toPublicUser(),
                        },
                    ]
                    : [],
            },
        })?.catch((e) => console.error(`[Gateway/${this.user_id}] error when sending bot guilds`, e));
    }));
    const activityInstances = await database_1.ActivityInstances.forGuilds(guilds.filter((guild) => "voice_states" in guild).map((guild) => guild.id));
    const readySupplementalGuilds = guilds.map((guild) => {
        if (!("voice_states" in guild))
            return { id: guild.id };
        const availableGuild = guild;
        return {
            id: availableGuild.id,
            voice_states: availableGuild.voice_states.map((state) => database_1.VoiceState.prototype.toPublicVoiceState.apply(state)),
            // embedded_activities is the older name for the same field, kept for clients that still read it
            embedded_activities: [],
            activity_instances: activityInstances.get(availableGuild.id) ?? [],
        };
    });
    const supplementalGuildMembers = guilds.map((guild) => (guildPresenceMembersByGuild.get(guild.id) ?? []).filter((m) => guildPresenceMap.has(m.id)).map(({ id, ...member }) => ({ ...member, user_id: id })));
    await (0, gateway_1.Send)(this, {
        op: util_1.OPCodes.DISPATCH,
        t: util_1.EVENTEnum.ReadySupplemental,
        s: this.sequence++,
        d: {
            guilds: readySupplementalGuilds,
            merged_members: supplementalGuildMembers,
            merged_presences: {
                friends: friendPresences.map(({ user, ...presence }) => ({
                    ...presence,
                    user_id: user.id,
                })),
                guilds: supplementalGuildMembers.map((members) => members.map((m) => ({ ...guildPresenceMap.get(m.user_id), user_id: m.user_id }))),
            },
            lazy_private_channels: [],
            disclose: [],
            game_invites: [],
        },
    });
    const pendingDispatches = this.pendingDispatches;
    this.pendingDispatches = undefined;
    for (const payload of pendingDispatches)
        await (0, gateway_1.Send)(this, { ...payload, s: this.sequence++ });
    for (const call of await database_1.PrivateCalls.activeFor(this.user_id).catch(() => []))
        await (0, gateway_1.Send)(this, { op: util_1.OPCodes.DISPATCH, t: "CALL_CREATE", s: this.sequence++, d: call });
    console.log(`[Gateway/${this.user_id}] IDENTIFY ${this.user_id} in ${totalSw.elapsed().totalMilliseconds}ms`, process.env.LOG_GATEWAY_TRACES ? JSON.stringify(d._trace, null, 2) : "");
    await (0, util_1.broadcastPresence)(this.user_id);
}
//# sourceMappingURL=Identify.js.map