"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rights = void 0;
exports.getRights = getRights;
const BitField_1 = require("./BitField");
const entities_1 = require("../../database/entities");
const HTTPError_1 = require("lambert-server/HTTPError");
const StaffRoles_1 = require("./StaffRoles");
class Rights extends BitField_1.BitField {
    constructor(bits = 0) {
        super(bits);
        if (this.bitfield & Rights.FLAGS.OPERATOR) {
            this.bitfield = ALL_RIGHTS;
        }
        for (const [right, implied] of Rights.IMPLIED)
            if (this.bitfield & right)
                this.bitfield |= implied;
    }
    static FLAGS = {
        OPERATOR: (0, BitField_1.BitFlag)(0), // has all rights
        UNUSED_1: (0, BitField_1.BitFlag)(1),
        MANAGE_GUILDS: (0, BitField_1.BitFlag)(2), // Manage all guilds instance-wide
        MANAGE_MESSAGES: (0, BitField_1.BitFlag)(3), // Can't see other messages but delete/edit them in channels that they can see
        UNUSED_2: (0, BitField_1.BitFlag)(4), //PREVIOUS IDENTITY: MANAGE_RATE_LIMITS
        UNUSED_3: (0, BitField_1.BitFlag)(5), //PREVIOUS IDENTITY: MANAGE_ROUTING - can create custom message routes to any channel/guild
        UNUSED_4: (0, BitField_1.BitFlag)(6), //PREVIOUS IDENTITY: MANAGE_TICKETS - can respond to and resolve support tickets
        MANAGE_USERS: (0, BitField_1.BitFlag)(7),
        UNUSED_5: (0, BitField_1.BitFlag)(8), //PREVIOUS IDENTITY ADD_MEMBERS - can manually add any members in their guilds
        BYPASS_RATE_LIMITS: (0, BitField_1.BitFlag)(9),
        UNUSED_6: (0, BitField_1.BitFlag)(10), //PREVIOUS IDENTITY: CREATE_APPLICATIONS
        UNUSED_7: (0, BitField_1.BitFlag)(11), //PREVIOUS IDENTITY: CREATE_CHANNELS - can create guild channels or threads in the guilds that they have permission
        UNUSED_8: (0, BitField_1.BitFlag)(12), //PREVIOUS IDENTITY: CREATE_DMS
        UNUSED_9: (0, BitField_1.BitFlag)(13), //PREVIOUS IDENTITY: CREATE_DM_GROUPS - can create group DMs or custom orphan channels
        CREATE_GUILDS: (0, BitField_1.BitFlag)(14),
        CREATE_INVITES: (0, BitField_1.BitFlag)(15), // can create mass invites in the guilds that they have CREATE_INSTANT_INVITE
        UNUSED_10: (0, BitField_1.BitFlag)(16), //PREVIOUS IDENTITY: CREATE_ROLES
        UNUSED_11: (0, BitField_1.BitFlag)(17), //PREVIOUS IDENTITY: CREATE_TEMPLATES
        UNUSED_12: (0, BitField_1.BitFlag)(18), //PREVIOUS IDENTITY: CREATE_WEBHOOKS
        JOIN_GUILDS: (0, BitField_1.BitFlag)(19),
        UNUSED_13: (0, BitField_1.BitFlag)(20), //PREVIOUS IDENTITY: PIN_MESSAGES
        SELF_ADD_REACTIONS: (0, BitField_1.BitFlag)(21),
        SELF_DELETE_MESSAGES: (0, BitField_1.BitFlag)(22),
        SELF_EDIT_MESSAGES: (0, BitField_1.BitFlag)(23),
        UNUSED_14: (0, BitField_1.BitFlag)(24), //PREVIOUS IDENTITY: SELF_EDIT_NAME
        SEND_MESSAGES: (0, BitField_1.BitFlag)(25),
        UNUSED_15: (0, BitField_1.BitFlag)(26), //PREVIOUS IDENTITY: USE_ACTIVITIES - use (game) activities in voice channels (e.g. Watch together)
        UNUSED_16: (0, BitField_1.BitFlag)(27), //PREVIOUS IDENTITY: USE_VIDEO
        UNUSED_17: (0, BitField_1.BitFlag)(28), //PREVIOUS IDENTITY: USE_VOICE
        UNUSED_18: (0, BitField_1.BitFlag)(29), //PREVIOUS IDENTITY: INVITE_USERS - can create user-specific invites in the guilds that they have INVITE_USERS
        UNUSED_19: (0, BitField_1.BitFlag)(30), //PREVIOUS IDENTITY: SELF_DELETE_DISABLE - can disable/delete own account
        UNUSED_20: (0, BitField_1.BitFlag)(31), //PREVIOUS IDENTITY: DEBTABLE -can use pay-to-use features
        UNUSED_21: (0, BitField_1.BitFlag)(32), //PREVIOUS IDENTITY: CREDITABLE - can receive money from monetisation related features
        KICK_BAN_MEMBERS: (0, BitField_1.BitFlag)(33),
        // can kick or ban guild or group DM members in the guilds/groups that they have KICK_MEMBERS, or BAN_MEMBERS
        SELF_LEAVE_GROUPS: (0, BitField_1.BitFlag)(34),
        // can leave the guilds or group DMs that they joined on their own (one can always leave a guild or group DMs they have been force-added)
        PRESENCE: (0, BitField_1.BitFlag)(35),
        // inverts the presence confidentiality default (OPERATOR's presence is not routed by default, others' are) for a given user
        UNUSED_22: (0, BitField_1.BitFlag)(36), //PREVIOUS IDENTITY: SELF_ADD_DISCOVERABLE - can mark discoverable guilds that they have permissions to mark as discoverable
        UNUSED_23: (0, BitField_1.BitFlag)(37), //PREVIOUS IDENTITY: MANAGE_GUILD_DIRECTORY - can change anything in the primary guild directory
        UNUSED_24: (0, BitField_1.BitFlag)(38), //PREVIOUS IDENTITY: POGGERS - can send confetti, screenshake, random user mention (@someone)
        UNUSED_25: (0, BitField_1.BitFlag)(39), //PREVIOUS IDENTITY: USE_ACHIEVEMENTS - can use achievements and cheers
        UNUSED_26: (0, BitField_1.BitFlag)(40), //PREVIOUS IDENTITY: INITIATE_INTERACTIONS - can initiate interactions
        UNUSED_27: (0, BitField_1.BitFlag)(41), //PREVIOUS IDENTITY: RESPOND_TO_INTERACTIONS - can respond to interactions
        SEND_BACKDATED_EVENTS: (0, BitField_1.BitFlag)(42), // can send backdated events
        USE_MASS_INVITES: (0, BitField_1.BitFlag)(43), // added per @xnacly's request - can accept mass invites
        UNUSED_28: (0, BitField_1.BitFlag)(44), //PREVIOUS IDENTITY: ACCEPT_INVITES - added per @xnacly's request - can accept user-specific invites and DM requests
        UNUSED_29: (0, BitField_1.BitFlag)(45), //PREVIOUS IDENTITY: SELF_EDIT_FLAGS - can modify own flags
        UNUSED_30: (0, BitField_1.BitFlag)(46), //PREVIOUS IDENTITY: EDIT_FLAGS - can set others' flags
        UNUSED_31: (0, BitField_1.BitFlag)(47), //PREVIOUS IDENTITY: MANAGE_GROUPS - can manage others' groups
        VIEW_SERVER_STATS: (0, BitField_1.BitFlag)(48), // added per @chrischrome's request - can view server stats)
        RESEND_VERIFICATION_EMAIL: (0, BitField_1.BitFlag)(49), // can resend verification emails (/auth/verify/resend)
        CREATE_REGISTRATION_TOKENS: (0, BitField_1.BitFlag)(50), // can create registration tokens (/auth/generate-registration-tokens)
        VIEW_USERS: (0, BitField_1.BitFlag)(51),
        MODERATE_USERS: (0, BitField_1.BitFlag)(52),
        VIEW_MODERATION: (0, BitField_1.BitFlag)(53),
        SUPPORT_USERS: (0, BitField_1.BitFlag)(54),
        MANAGE_STAFF: (0, BitField_1.BitFlag)(55),
        VIEW_AUDIT_LOG: (0, BitField_1.BitFlag)(56),
    };
    static IMPLIED = [
        [(0, BitField_1.BitFlag)(7), (0, BitField_1.BitFlag)(51) | (0, BitField_1.BitFlag)(52) | (0, BitField_1.BitFlag)(53) | (0, BitField_1.BitFlag)(54)],
        [(0, BitField_1.BitFlag)(52), (0, BitField_1.BitFlag)(53)],
    ];
    any(permission, checkOperator = true) {
        return (checkOperator && super.any(Rights.FLAGS.OPERATOR)) || super.any(permission);
    }
    has(permission, checkOperator = true) {
        return (checkOperator && super.has(Rights.FLAGS.OPERATOR)) || super.has(permission);
    }
    hasThrow(permission) {
        if (this.has(permission))
            return true;
        throw new HTTPError_1.HTTPError(`You are missing the following rights ${permission}`, 403);
    }
}
exports.Rights = Rights;
const ALL_RIGHTS = Object.values(Rights.FLAGS).reduce((total, val) => total | val, BigInt(0));
async function getRights(user_id) {
    const user = await entities_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, rights: true } });
    return (0, StaffRoles_1.effectiveRights)(user.id, user.rights);
}
//# sourceMappingURL=Rights.js.map