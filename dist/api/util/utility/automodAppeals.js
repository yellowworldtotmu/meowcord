"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicAppealState = exports.describeRestriction = exports.appealRestrictionOf = exports.APPEAL_MESSAGE_LIMIT = void 0;
exports.appealState = appealState;
exports.submitAppeal = submitAppeal;
exports.resolveAutomodAppeal = resolveAutomodAppeal;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const instanceAutomod_1 = require("./instanceAutomod");
exports.APPEAL_MESSAGE_LIMIT = 1000;
const RULE_REASONS = {
    hard_r: "a slur in a message or name",
    soft_a: "a slur in a message or name",
    word: "a word on one of the instance's blocked word lists",
    name_blocklist: "a name on the instance's blocked name list",
    ip_limit: "too many signups from your network in one day",
    ip_account_limit: "too many accounts from your network",
    everyone_spam: "pinging @everyone or @here too often",
    mention_spam: "mentioning too many people at once",
    flood: "sending too many messages too fast",
    duplicate: "posting the same message in several places",
    link_spam: "posting many links from a new account",
    new_account_burst: "several new accounts posting the same thing at the same time",
    join_raid: "joining as part of a raid",
    mention_raid: "mention spam as part of a raid",
    dm_raid: "messaging many server members as part of a raid",
    scam_link: "posting a known scam link",
    duplicate_attachment: "posting the same file repeatedly",
    dm_spam: "sending the same direct message to many people",
    signup_bot: "a signup that looked automated",
    quarantine: "posting links or invites while new",
    verification_level: "a server's verification rules",
    explicit_content: "the explicit content filter",
};
const ACTIONS_FOR = {
    held: ["hold"],
    suspended: ["suspend", "federation_block"],
    disabled: ["disable", "federation_block"],
};
const appealRestrictionOf = (user, now = Date.now()) => {
    if (user.join_status === "pending")
        return "held";
    if (user.suspended_until && new Date(user.suspended_until).getTime() > now)
        return "suspended";
    if (user.account_standing === schemas_1.AccountStandingState.SUSPENDED || (user.disabled && (BigInt(user.flags ?? 0) & schemas_1.UserFlags.FLAGS.DISABLED) !== 0n))
        return "disabled";
    return null;
};
exports.appealRestrictionOf = appealRestrictionOf;
const describeRestriction = (restriction, rule, at) => {
    const when = at ? ` on ${new Date(at).toUTCString()}` : "";
    const what = restriction === "held" ? "held for review" : restriction;
    if (rule && RULE_REASONS[rule])
        return `Automod ${what === "held for review" ? "held this account for review" : `${what} this account`}${when} for ${RULE_REASONS[rule]}.`;
    if (restriction === "held")
        return "New accounts on this instance wait for a moderator to approve them.";
    return `A moderator ${what} this account${when}.`;
};
exports.describeRestriction = describeRestriction;
async function appealState(user) {
    const restriction = (0, exports.appealRestrictionOf)(user);
    if (!restriction)
        return { restricted: false };
    const action = await database_1.AutomodAction.findOne({
        where: { user_id: user.id, action: (0, typeorm_1.In)(ACTIONS_FOR[restriction]), reversed: false },
        order: { created_at: "DESC" },
        select: { id: true, rule: true, created_at: true, action: true },
    });
    const untilKey = restriction === "suspended" && user.suspended_until ? new Date(user.suspended_until).getTime() : "manual";
    const restriction_key = `${restriction}:${action?.id ?? untilKey}`;
    const appeal = await database_1.AutomodAppeal.findOne({ where: { user_id: user.id, restriction_key } });
    return {
        restricted: true,
        restriction,
        restriction_key,
        action,
        reason: (0, exports.describeRestriction)(restriction, action?.rule, action?.created_at),
        until: restriction === "suspended" && user.suspended_until ? new Date(user.suspended_until).toISOString() : null,
        appeal,
    };
}
const publicAppealState = (state) => state.restricted
    ? {
        restricted: true,
        restriction: state.restriction,
        reason: state.reason,
        until: state.until,
        can_appeal: !state.appeal,
        appeal: state.appeal ? { status: state.appeal.status, created_at: state.appeal.created_at, message: state.appeal.message } : null,
    }
    : { restricted: false, can_appeal: false, appeal: null };
exports.publicAppealState = publicAppealState;
async function submitAppeal(user, message) {
    const state = await appealState(user);
    if (!state.restricted)
        return { state, created: false };
    if (state.appeal)
        return { state, created: false };
    const appeal = database_1.AutomodAppeal.create({
        user_id: user.id,
        username: user.username ?? null,
        restriction: state.restriction,
        restriction_key: state.restriction_key,
        action_id: state.action?.id ?? null,
        rule: state.action?.rule ?? null,
        reason: state.reason,
        message: message.trim().slice(0, exports.APPEAL_MESSAGE_LIMIT),
    });
    const saved = await appeal.save().catch(() => null);
    return { state: { ...state, appeal: saved ?? (await database_1.AutomodAppeal.findOne({ where: { user_id: user.id, restriction_key: state.restriction_key } })) }, created: !!saved };
}
async function resolveAutomodAppeal(appeal, accepted, staff_id) {
    const claimed = await database_1.AutomodAppeal.update({ id: appeal.id, status: "pending" }, { status: accepted ? "accepted" : "denied", resolved_at: new Date(), resolved_by: staff_id });
    if (!claimed.affected)
        return false;
    if (!accepted)
        return true;
    const action = appeal.action_id ? await database_1.AutomodAction.findOne({ where: { id: appeal.action_id } }) : null;
    if (action && !action.reversed)
        await (0, instanceAutomod_1.reverseAutomodAction)(action, staff_id, "false_positive");
    if (appeal.restriction === "held")
        await database_1.User.update({ id: appeal.user_id, join_status: "pending" }, { join_status: "approved" });
    if (appeal.restriction === "suspended")
        await database_1.User.update({ id: appeal.user_id }, { suspended_until: null });
    if (appeal.restriction === "disabled")
        await database_1.User.update({ id: appeal.user_id }, { disabled: false, account_standing: null, flags: () => `flags & ~${schemas_1.UserFlags.FLAGS.DISABLED}` });
    return true;
}
//# sourceMappingURL=automodAppeals.js.map