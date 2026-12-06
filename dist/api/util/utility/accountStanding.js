"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VIOLATION_TYPE_LABELS = exports.getUserViolations = exports.accountStanding = exports.isActiveViolation = void 0;
exports.automaticAccountStanding = automaticAccountStanding;
exports.toClassification = toClassification;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
// a violation counts against the user until it expires, unless an appeal overturned it
const isActiveViolation = (violation, now = new Date()) => violation.expires_at > now && violation.appeal_status !== schemas_1.AppealStatusValue.CLASSIFICATION_INVALIDATED;
exports.isActiveViolation = isActiveViolation;
/**
 * The standing shown on the user's account standing page: the staff override when set, otherwise suspended for
 * disabled accounts, or one step down per active violation (1 limited, 2 very limited, 3+ at risk).
 */
function automaticAccountStanding(user, violations) {
    if (user.disabled || (user.suspended_until && new Date(user.suspended_until).getTime() > Date.now()))
        return schemas_1.AccountStandingState.SUSPENDED;
    const active = violations.filter((v) => (0, exports.isActiveViolation)(v)).length;
    if (active === 0)
        return schemas_1.AccountStandingState.ALL_GOOD;
    if (active === 1)
        return schemas_1.AccountStandingState.LIMITED;
    if (active === 2)
        return schemas_1.AccountStandingState.VERY_LIMITED;
    return schemas_1.AccountStandingState.AT_RISK;
}
const accountStanding = (user, violations) => user.account_standing ?? automaticAccountStanding(user, violations);
exports.accountStanding = accountStanding;
const getUserViolations = (user_id) => database_1.UserViolation.find({ where: { user_id }, order: { created_at: "DESC" } });
exports.getUserViolations = getUserViolations;
exports.VIOLATION_TYPE_LABELS = {
    1: "Other",
    100: "Unsolicited adult content",
    200: "Non-consensual adult content",
    210: "Glorifying violence",
    220: "Hate speech",
    230: "Cracked accounts",
    240: "Illicit goods",
    250: "Social engineering",
    280: "Child safety",
    290: "Harassment and bullying",
    310: "Harassment and bullying",
    320: "Hateful conduct",
    390: "Harassment and bullying",
    711: "Impersonation",
    720: "Ban evasion",
    3010: "Malicious conduct",
    3030: "Spam",
    4000: "Non-consensual adult content",
    4010: "Fraud",
    5090: "Self-harm",
    5305: "Doxxing",
    5411: "Underage user",
    5440: "Copyright infringement",
};
// the shape discord's client renders on the account standing page
function toClassification(violation) {
    return {
        id: violation.id,
        classification_type: violation.classification_type,
        // the client puts this after "You broke the rules for", so it's the rule; the staff's own words go in staff_message,
        // which the patched client shows under that heading in the violation's popup
        description: exports.VIOLATION_TYPE_LABELS[violation.classification_type] ?? exports.VIOLATION_TYPE_LABELS[1],
        staff_message: violation.description,
        explainer_link: util_1.Config.get().general.tosPage ?? "",
        actions: violation.actions.map((action, i) => ({
            id: `${violation.id}${i}`,
            action_type: action.action_type,
            descriptions: action.descriptions,
        })),
        max_expiration_time: violation.expires_at.toISOString(),
        flagged_content: violation.flagged_content ?? [],
        // null tells the client the user can still appeal
        appeal_status: violation.appeal_status ? { status: violation.appeal_status } : null,
        is_coppa: false,
        is_spam: violation.classification_type === schemas_1.ClassificationType.SPAM,
        appeal_ingestion_type: schemas_1.AppealIngestionType.IN_APP,
    };
}
//# sourceMappingURL=accountStanding.js.map