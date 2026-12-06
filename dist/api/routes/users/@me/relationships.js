"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
// the "allow friend requests from" toggles in privacy settings
const FRIEND_SOURCE_MUTUAL_FRIENDS = 2;
const FRIEND_SOURCE_MUTUAL_GUILDS = 4;
const FRIEND_SOURCE_EVERYONE = 8;
const FRIEND_SOURCE_ALL = 14;
/** Whether the target's privacy settings let the sender send them a friend request. */
async function acceptsFriendRequestFrom(target, sender, sharedGuilds, privacy) {
    const flags = privacy?.friendSourceFlags?.value ?? FRIEND_SOURCE_ALL;
    if (flags & FRIEND_SOURCE_EVERYONE)
        return true;
    // only from servers where they allow direct messages
    if (flags & FRIEND_SOURCE_MUTUAL_GUILDS) {
        const restricted = new Set((privacy?.restrictedGuildIds ?? []).map(String));
        if (sharedGuilds.some((guild) => !restricted.has(guild)))
            return true;
    }
    if (flags & FRIEND_SOURCE_MUTUAL_FRIENDS) {
        const mutual = await database_1.Relationship.query(`SELECT 1 FROM relationships a INNER JOIN relationships b ON a.to_id = b.to_id WHERE a.from_id = $1 AND b.from_id = $2 AND a.type = $3 AND b.type = $3 LIMIT 1`, [sender, target, schemas_1.RelationshipType.FRIEND]);
        if (mutual.length)
            return true;
    }
    return false;
}
const userProjection = ["relationships", ...schemas_1.PublicUserProjection];
const MAX_NOTE_LENGTH = 120;
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "RelationshipListSchema",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        relations: { relationships: { to: true } },
        select: { id: true, relationships: true },
    });
    const related_users = user.relationships.map((r) => r.toPublicRelationship());
    return res.json(related_users);
});
router.put("/:user_id", (0, middlewares_1.route)({
    requestBody: "RelationshipCreateSchema",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => await updateRelationship(req, res, await database_1.User.findOneOrFail({
    where: { id: req.params.user_id },
    relations: { relationships: { to: true } },
    select: Object.fromEntries(userProjection.map((i) => [i, true])), // TODO: cleanup
}), req.body.type ?? schemas_1.RelationshipType.FRIEND));
router.patch("/:user_id", (0, middlewares_1.route)({
    requestBody: "RelationshipModifySchema",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const rel = await database_1.Relationship.findOneOrFail({
        where: {
            from_id: req.user_id,
            to_id: req.params.user_id,
        },
    });
    rel.nickname = body.nickname;
    await Promise.all([
        (0, util_2.emitEvent)({
            event: "RELATIONSHIP_UPDATE",
            data: {
                ...rel.toPublicRelationship(),
                // should_notify: true, // TODO: this apparently isn't valid?
            },
            user_id: req.user_id,
        }),
        rel.save(),
    ]);
    res.send(204);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "SendRelationshipRequestSchema",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => await updateRelationship(req, res, await database_1.User.findOneOrFail({
    relations: { relationships: { to: true } },
    select: Object.fromEntries(userProjection.map((i) => [i, true])), // TODO: cleanup
    where: req.body.discriminator && Number(req.body.discriminator) !== 0
        ? {
            discriminator: String(req.body.discriminator).padStart(4, "0"), //Discord send the discriminator as integer, we need to add leading zeroes
            username: req.body.username,
        }
        : {
            discriminator: "0",
            username: (0, typeorm_1.ILike)(String(req.body.username).replace(/[\\%_]/g, "\\$&")),
        },
}), req.body.type));
router.put("/:user_id/ignore", (0, middlewares_1.route)({
    responses: { 204: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { user_id } = req.params;
    if (user_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't ignore yourself");
    const target = await database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true } });
    const existing = await database_1.Relationship.findOne({
        where: { from_id: req.user_id, to_id: target.id },
        relations: { to: true },
    });
    const relationship = existing ??
        database_1.Relationship.create({
            from_id: req.user_id,
            to_id: target.id,
            type: schemas_1.RelationshipType.NONE,
            since: new Date(),
        });
    relationship.user_ignored = true;
    await relationship.save();
    const saved = existing ??
        (await database_1.Relationship.findOneOrFail({
            where: { id: relationship.id },
            relations: { to: true },
        }));
    if (existing)
        await (0, util_2.emitEvent)({
            event: "RELATIONSHIP_UPDATE",
            data: saved.toPublicRelationship(),
            user_id: req.user_id,
        });
    else
        await (0, util_2.emitEvent)({
            event: "RELATIONSHIP_ADD",
            data: { ...saved.toPublicRelationship(), should_notify: false },
            user_id: req.user_id,
        });
    res.sendStatus(204);
});
router.delete("/:user_id/ignore", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { user_id } = req.params;
    const relationship = await database_1.Relationship.findOne({
        where: { from_id: req.user_id, to_id: user_id },
        relations: { to: true },
    });
    if (!relationship?.user_ignored)
        return res.sendStatus(204);
    relationship.user_ignored = false;
    if (relationship.type === schemas_1.RelationshipType.NONE) {
        await database_1.Relationship.delete({ id: relationship.id });
        await (0, util_2.emitEvent)({
            event: "RELATIONSHIP_REMOVE",
            data: relationship.toPartialRelationship(),
            user_id: req.user_id,
        });
    }
    else {
        await relationship.save();
        await (0, util_2.emitEvent)({
            event: "RELATIONSHIP_UPDATE",
            data: relationship.toPublicRelationship(),
            user_id: req.user_id,
        });
    }
    res.sendStatus(204);
});
router.delete("/:user_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { user_id } = req.params;
    if (user_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't remove yourself as a friend");
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: Object.fromEntries(userProjection.map((i) => [i, true])), // TODO: cleanup
        relations: { relationships: true },
    });
    const friend = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: Object.fromEntries(userProjection.map((i) => [i, true])), // TODO: cleanup
        relations: { relationships: true },
    });
    const relationship = user.relationships.find((x) => x.to_id === user_id);
    const friendRequest = friend.relationships.find((x) => x.to_id === req.user_id);
    if (!relationship)
        throw new HTTPError_1.HTTPError("You are not friends with the user", 404);
    if (relationship?.type === schemas_1.RelationshipType.BLOCKED) {
        // unblock user
        await Promise.all([
            database_1.Relationship.delete({ id: relationship.id }),
            (0, util_2.emitEvent)({
                event: "RELATIONSHIP_REMOVE",
                user_id: req.user_id,
                data: relationship.toPublicRelationship(),
            }),
        ]);
        return res.sendStatus(204);
    }
    if (friendRequest && friendRequest.type !== schemas_1.RelationshipType.BLOCKED) {
        await Promise.all([
            database_1.Relationship.delete({ id: friendRequest.id }),
            await (0, util_2.emitEvent)({
                event: "RELATIONSHIP_REMOVE",
                data: friendRequest.toPublicRelationship(),
                user_id: user_id,
            }),
        ]);
    }
    await Promise.all([
        database_1.Relationship.delete({ id: relationship.id }),
        (0, util_2.emitEvent)({
            event: "RELATIONSHIP_REMOVE",
            data: relationship.toPublicRelationship(),
            user_id: req.user_id,
        }),
    ]);
    return res.sendStatus(204);
});
async function updateRelationship(req, res, friend, type) {
    const id = friend.id;
    if (id === req.user_id)
        throw util_2.DiscordApiErrors.CANNOT_FRIEND_SELF;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        relations: { relationships: { to: true } },
        select: Object.fromEntries(userProjection.map((i) => [i, true])), //TODO: cleanup
    });
    const note = typeof req.body?.note === "string" ? req.body.note.replace(/\n/g, " ").trim() : "";
    if (note.length > MAX_NOTE_LENGTH)
        throw (0, util_2.FieldErrors)({
            note: {
                code: "BASE_TYPE_MAX_LENGTH",
                message: `Must be ${MAX_NOTE_LENGTH} or fewer in length.`,
            },
        });
    const ownRow = user.relationships.find((x) => x.to_id === id);
    const theirRow = friend.relationships.find((x) => x.to_id === req.user_id);
    let relationship = ownRow?.type === schemas_1.RelationshipType.NONE && type !== schemas_1.RelationshipType.BLOCKED ? undefined : ownRow;
    const friendRequest = theirRow?.type === schemas_1.RelationshipType.NONE ? undefined : theirRow;
    // TODO: you can add infinitely many blocked users (should this be prevented?)
    if (type === schemas_1.RelationshipType.BLOCKED) {
        if (relationship) {
            if (relationship.type === schemas_1.RelationshipType.BLOCKED)
                throw new HTTPError_1.HTTPError("You already blocked the user");
            relationship.type = schemas_1.RelationshipType.BLOCKED;
            await relationship.save();
        }
        else {
            relationship = await database_1.Relationship.create({
                to_id: id,
                type: schemas_1.RelationshipType.BLOCKED,
                from_id: req.user_id,
                since: new Date(),
            }).save();
        }
        if (friendRequest && friendRequest.type !== schemas_1.RelationshipType.BLOCKED) {
            await Promise.all([
                database_1.Relationship.delete({ id: friendRequest.id }),
                (0, util_2.emitEvent)({
                    event: "RELATIONSHIP_REMOVE",
                    data: friendRequest.toPartialRelationship(),
                    user_id: id,
                }),
            ]);
        }
        relationship.to ??= friend;
        await (0, util_2.emitEvent)({
            event: "RELATIONSHIP_ADD",
            data: relationship.toPublicRelationship(),
            user_id: req.user_id,
        });
        return res.sendStatus(204);
    }
    const { maxFriends } = util_2.Config.get().limits.user;
    if (user.relationships.length >= maxFriends)
        throw util_2.DiscordApiErrors.MAXIMUM_FRIENDS.withParams(maxFriends);
    let isStrangerRequest = true;
    const ownMemberships = (await database_1.Member.find({ where: { id: req.user_id }, select: { guild_id: true } })).map((x) => x.guild_id);
    const targetMemberships = (await database_1.Member.find({ where: { id }, select: { guild_id: true } })).map((x) => x.guild_id);
    const sharedGuilds = ownMemberships.filter((x) => targetMemberships.includes(x));
    if (sharedGuilds.length > 0)
        isStrangerRequest = false;
    const targetPrivacy = (await database_1.UserSettingsProtos.getOrDefault(id)).userSettings?.privacy;
    // accepting their request is always fine; a new one has to get past their privacy settings
    const accepting = friendRequest?.type === schemas_1.RelationshipType.OUTGOING_REQUEST;
    const settled = friendRequest?.type === schemas_1.RelationshipType.BLOCKED || friendRequest?.type === schemas_1.RelationshipType.FRIEND; // refused or rejected below
    if (!accepting && !settled && !(await acceptsFriendRequestFrom(id, req.user_id, sharedGuilds, targetPrivacy)))
        throw util_2.DiscordApiErrors.INCOMING_FRIEND_REQUESTS_DISABLED;
    if (!accepting && !settled && !req.user_bot)
        await (0, util_1.checkContactSpam)({ user_id: req.user_id, target_id: id, kind: "friend", rights: req.rights, federated: !!req.user?.federated_instance, account: req.user });
    // "show personalized messages" off leaves the note off their side of the request
    const theirNote = targetPrivacy?.hideFriendRequestNotes?.value ? undefined : note || undefined;
    let incoming_relationship = database_1.Relationship.create({
        ...(theirRow?.type === schemas_1.RelationshipType.NONE && {
            id: theirRow.id,
            user_ignored: theirRow.user_ignored,
        }),
        nickname: undefined,
        type: schemas_1.RelationshipType.INCOMING_REQUEST,
        to: user,
        from: friend,
        since: new Date(),
        stranger_request: isStrangerRequest,
        note: theirNote,
    });
    let outgoing_relationship = database_1.Relationship.create({
        ...(ownRow?.type === schemas_1.RelationshipType.NONE && {
            id: ownRow.id,
            user_ignored: ownRow.user_ignored,
        }),
        nickname: undefined,
        type: schemas_1.RelationshipType.OUTGOING_REQUEST,
        to: friend,
        from: user,
        since: new Date(),
        note: note || undefined,
    });
    if (friendRequest) {
        if (friendRequest.type === schemas_1.RelationshipType.BLOCKED)
            throw util_2.DiscordApiErrors.FRIEND_REQUEST_BLOCKED;
        if (friendRequest.type === schemas_1.RelationshipType.FRIEND)
            throw util_2.DiscordApiErrors.ALREADY_FRIENDS;
        // accept friend request
        incoming_relationship = friendRequest;
        incoming_relationship.type = schemas_1.RelationshipType.FRIEND;
        incoming_relationship.note = null;
    }
    if (relationship) {
        if (relationship.type === schemas_1.RelationshipType.OUTGOING_REQUEST)
            throw new HTTPError_1.HTTPError("You already sent a friend request");
        if (relationship.type === schemas_1.RelationshipType.BLOCKED)
            throw new HTTPError_1.HTTPError("Unblock the user before sending a friend request");
        if (relationship.type === schemas_1.RelationshipType.FRIEND)
            throw util_2.DiscordApiErrors.ALREADY_FRIENDS;
        outgoing_relationship = relationship;
        outgoing_relationship.type = schemas_1.RelationshipType.FRIEND;
        outgoing_relationship.note = null;
    }
    await Promise.all([
        incoming_relationship.save(),
        outgoing_relationship.save(),
        (0, util_2.emitEvent)({
            event: "RELATIONSHIP_ADD",
            data: outgoing_relationship.toPublicRelationship(),
            user_id: req.user_id,
        }),
        (0, util_2.emitEvent)({
            event: "RELATIONSHIP_ADD",
            data: {
                ...incoming_relationship.toPublicRelationship(),
                should_notify: true,
            },
            user_id: id,
        }),
    ]);
    if (incoming_relationship.type === schemas_1.RelationshipType.FRIEND && outgoing_relationship.type === schemas_1.RelationshipType.FRIEND) {
        const [ownPresence, friendPresence, ownUser] = await Promise.all([(0, util_2.getUserPresence)(req.user_id), (0, util_2.getUserPresence)(id), database_1.User.getPublicUser(req.user_id)]);
        await Promise.all([
            (0, util_2.emitEvent)({
                event: "PRESENCE_UPDATE",
                data: { user: friend.toPublicUser(), ...friendPresence },
                user_id: req.user_id,
            }),
            (0, util_2.emitEvent)({
                event: "PRESENCE_UPDATE",
                data: { user: ownUser, ...ownPresence },
                user_id: id,
            }),
        ]);
    }
    return res.sendStatus(204);
}
exports.default = router;
//# sourceMappingURL=relationships.js.map