"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.explicitFilterApplies = exports.EXPLICIT_FILTER_ALL_MEMBERS = exports.EXPLICIT_FILTER_MEMBERS_WITHOUT_ROLES = exports.EXPLICIT_FILTER_DISABLED = exports.MEMBERSHIP_AGE_REQUIRED_MS = exports.ACCOUNT_AGE_REQUIRED_MS = void 0;
exports.verificationShortfall = verificationShortfall;
exports.verificationMessage = verificationMessage;
exports.explicitReason = explicitReason;
exports.ACCOUNT_AGE_REQUIRED_MS = 5 * 60 * 1000;
exports.MEMBERSHIP_AGE_REQUIRED_MS = 10 * 60 * 1000;
function verificationShortfall(level, facts, requirePhoneForHighest = true) {
    if (level >= 1 && !facts.verified)
        return "email";
    if (level >= 2 && facts.accountAgeMs < exports.ACCOUNT_AGE_REQUIRED_MS)
        return "account_age";
    if (level >= 3 && facts.memberAgeMs < exports.MEMBERSHIP_AGE_REQUIRED_MS)
        return "membership_age";
    if (level >= 4 && requirePhoneForHighest && !facts.phone)
        return "phone";
    return null;
}
function verificationMessage(shortfall, facts) {
    const minutes = (ms) => Math.max(1, Math.ceil(ms / 60_000));
    if (shortfall === "email")
        return "This server requires a verified email address before you can talk here. Verify your email in User Settings.";
    if (shortfall === "account_age")
        return `This server requires accounts to be at least 5 minutes old before they can talk here. Try again in ${minutes(exports.ACCOUNT_AGE_REQUIRED_MS - facts.accountAgeMs)} minute${minutes(exports.ACCOUNT_AGE_REQUIRED_MS - facts.accountAgeMs) === 1 ? "" : "s"}.`;
    if (shortfall === "membership_age")
        return `This server requires you to be a member for 10 minutes before you can talk here. Try again in ${minutes(exports.MEMBERSHIP_AGE_REQUIRED_MS - facts.memberAgeMs)} minute${minutes(exports.MEMBERSHIP_AGE_REQUIRED_MS - facts.memberAgeMs) === 1 ? "" : "s"}.`;
    return "This server requires a verified phone number before you can talk here. Add one in User Settings.";
}
exports.EXPLICIT_FILTER_DISABLED = 0;
exports.EXPLICIT_FILTER_MEMBERS_WITHOUT_ROLES = 1;
exports.EXPLICIT_FILTER_ALL_MEMBERS = 2;
const explicitFilterApplies = (level, hasRoles) => level === exports.EXPLICIT_FILTER_ALL_MEMBERS || (level === exports.EXPLICIT_FILTER_MEMBERS_WITHOUT_ROLES && !hasRoles);
exports.explicitFilterApplies = explicitFilterApplies;
const isMedia = (contentType) => !!contentType && /^(?:image|video)\//i.test(contentType);
function explicitReason(file, config) {
    if (!config.enabled)
        return null;
    if (file.hash && config.blockedHashes.some((hash) => hash.toLowerCase() === file.hash.toLowerCase()))
        return "hash";
    const words = [file.filename, file.description, file.title]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
    if (config.terms.some((term) => words.includes(term.toLowerCase())))
        return "name";
    if (config.flagAllMedia && isMedia(file.content_type))
        return "media";
    return null;
}
//# sourceMappingURL=GuildVerification.js.map