"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quarantineEndsAt = quarantineEndsAt;
exports.quarantineViolation = quarantineViolation;
exports.quarantineMessage = quarantineMessage;
const SpamDetector_1 = require("./SpamDetector");
const ScamLinks_1 = require("./ScamLinks");
const HOUR = 60 * 60 * 1000;
function quarantineEndsAt(accountCreatedAt, config, now = Date.now()) {
    if (!config.enabled || config.hours <= 0)
        return null;
    const ends = accountCreatedAt + config.hours * HOUR;
    return ends > now ? ends : null;
}
function quarantineViolation(message, config) {
    const content = message.content ?? "";
    const own = (message.ownHosts ?? []).map((host) => host.toLowerCase());
    if (!config.allowLinks && (0, ScamLinks_1.extractLinks)(content).some((link) => !own.some((host) => link.host === host || link.host.endsWith(`.${host}`))))
        return "links";
    if (!config.allowAttachments && (message.attachments ?? 0) > 0)
        return "attachments";
    if (!config.allowEmbeds && (message.embeds ?? 0) > 0)
        return "embeds";
    if ((0, SpamDetector_1.hasEveryoneMention)(content) || (0, SpamDetector_1.countSpamMentions)(content) > Math.max(0, config.maxMentions))
        return "mentions";
    return null;
}
function quarantineMessage(reason, config, endsAt) {
    const until = new Date(endsAt).toUTCString();
    const what = reason === "links"
        ? "post links"
        : reason === "attachments"
            ? "upload files"
            : reason === "embeds"
                ? "send embeds"
                : reason === "mentions"
                    ? `mention more than ${config.maxMentions} ${config.maxMentions === 1 ? "person" : "people"} or use @everyone`
                    : `start more than ${config.maxDms} new direct message${config.maxDms === 1 ? "" : "s"}`;
    return `New accounts on this instance can't ${what} for their first ${config.hours} hours. This lifts on ${until}, or sooner if a moderator clears your account.`;
}
//# sourceMappingURL=Quarantine.js.map