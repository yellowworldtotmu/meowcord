"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const IpGroups_1 = require("@spacebar/util/util/IpGroups");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
const cleanList = (entries, label, max, valid, maxLength = 253) => {
    const cleaned = [...new Set(entries.map((entry) => entry.trim().toLowerCase()).filter(Boolean))];
    if (cleaned.length > max)
        throw new HTTPError_1.HTTPError(`${label} can hold up to ${max} entries`, 400);
    const bad = cleaned.find((entry) => entry.length > maxLength || !valid(entry));
    if (bad)
        throw new HTTPError_1.HTTPError(`${label} has an entry that isn't valid: ${bad.slice(0, 80)}`, 400);
    return cleaned;
};
const isDomain = (entry) => /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?(?:\.[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?)+$/u.test(entry.replace(/^\*\./, ""));
const assignKnown = (target, source, skip = []) => {
    if (!source)
        return;
    const record = target;
    for (const [key, value] of Object.entries(source))
        if (key in record && !skip.includes(key) && value !== undefined)
            record[key] = value;
};
const cleanTerms = (terms, label, max) => {
    const cleaned = [...new Set(terms.map((term) => term.trim()).filter(Boolean))];
    if (cleaned.length > max || cleaned.some((term) => term.length > 64))
        throw new HTTPError_1.HTTPError(`${label} can hold up to ${max} entries of up to 64 characters each`, 400);
    return cleaned;
};
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    requestBody: "AdminAutomodSettingsSchema",
    description: "Save one or more automod sections. Lists replace the stored list.",
}), async (req, res) => {
    const body = req.body;
    const config = util_1.Config.get();
    const { automod, register, user, guild } = config;
    if (body.identityBlockedTerms !== undefined) {
        const terms = cleanTerms(body.identityBlockedTerms, "Blocked name words", 256);
        if (terms.some((term) => !/^[\p{L}\p{N}]+$/u.test(term)))
            throw new HTTPError_1.HTTPError("Blocked name words can only contain letters and numbers", 400);
        user.identityBlockedTerms = terms;
    }
    if (body.wordLists !== undefined) {
        const ids = new Set();
        automod.wordLists = body.wordLists.map((list) => {
            const id = list.id && /^[\w-]{1,64}$/.test(list.id) && !ids.has(list.id) ? list.id : node_crypto_1.default.randomUUID();
            ids.add(id);
            if (!list.name.trim())
                throw new HTTPError_1.HTTPError("Give every word list a name", 400);
            return {
                id,
                name: list.name.trim().slice(0, 64),
                terms: cleanTerms(list.terms, `The "${list.name.trim()}" list`, 500),
                action: list.action,
                suspendDays: Math.min(Math.max(Math.round(list.suspendDays ?? 7), 1), 365),
            };
        });
    }
    if (body.allowList !== undefined)
        automod.allowList = cleanTerms(body.allowList, "The allow list", 500).map((entry) => entry.slice(0, 200));
    if (body.slurs)
        Object.assign(automod.slurs, body.slurs);
    if (body.ipAllowList !== undefined)
        automod.ipAllowList = cleanList(body.ipAllowList, "The address allow list", 500, (entry) => !!(0, IpGroups_1.parseIpRange)(entry), 64);
    if (body.scam) {
        const { extraDomains, allowDomains, remoteListUrl } = body.scam;
        assignKnown(automod.scam, body.scam, ["extraDomains", "allowDomains", "remoteListUrl"]);
        if (extraDomains !== undefined)
            automod.scam.extraDomains = cleanList(extraDomains, "Extra scam domains", 2000, isDomain);
        if (allowDomains !== undefined)
            automod.scam.allowDomains = cleanList(allowDomains, "Allowed link domains", 2000, isDomain);
        if (remoteListUrl !== undefined) {
            const url = remoteListUrl.trim();
            if (url && !/^https?:\/\/[^\s]+$/i.test(url))
                throw new HTTPError_1.HTTPError("The remote scam list must be an http or https address", 400);
            automod.scam.remoteListUrl = url;
        }
    }
    if (body.signup) {
        const { deniedEmailDomains, allowedEmailDomains } = body.signup;
        assignKnown(automod.signup, body.signup, ["deniedEmailDomains", "allowedEmailDomains"]);
        if (deniedEmailDomains !== undefined)
            automod.signup.deniedEmailDomains = cleanList(deniedEmailDomains, "Denied email domains", 2000, isDomain);
        if (allowedEmailDomains !== undefined)
            automod.signup.allowedEmailDomains = cleanList(allowedEmailDomains, "Allowed email domains", 2000, isDomain);
    }
    assignKnown(automod.quarantine, body.quarantine);
    assignKnown(automod.verification, body.verification);
    assignKnown(automod.federation, body.federation);
    if (body.explicitContent) {
        const { terms, blockedHashes } = body.explicitContent;
        assignKnown(automod.explicitContent, body.explicitContent, ["terms", "blockedHashes"]);
        if (terms !== undefined)
            automod.explicitContent.terms = cleanTerms(terms, "Explicit file name words", 500).map((term) => term.toLowerCase());
        if (blockedHashes !== undefined)
            automod.explicitContent.blockedHashes = cleanList(blockedHashes, "Blocked file hashes", 5000, (entry) => /^[0-9a-f]{64}$/.test(entry), 64);
    }
    if (body.login)
        Object.assign(automod.login, body.login);
    if (body.registration) {
        const { joinReasonRequired, joinReasonMinLength, requireApproval, maxAccountsPerIpPerDay, maxAccountsPerIp } = body.registration;
        if (joinReasonRequired !== undefined)
            register.joinReason.required = joinReasonRequired;
        if (joinReasonMinLength !== undefined)
            register.joinReason.minLength = Math.min(joinReasonMinLength, register.joinReason.maxLength);
        if (requireApproval !== undefined)
            register.requireApproval = requireApproval;
        if (maxAccountsPerIpPerDay !== undefined)
            automod.registration.maxAccountsPerIpPerDay = maxAccountsPerIpPerDay;
        if (maxAccountsPerIp !== undefined)
            automod.registration.maxAccountsPerIp = maxAccountsPerIp;
    }
    if (body.spam) {
        const spam = automod.spam;
        for (const [key, value] of Object.entries(body.spam)) {
            if (!(key in spam) || value === undefined)
                continue;
            if (key === "ignoreLinkDomains") {
                automod.spam.ignoreLinkDomains = cleanList(value, "Link domains spam rules ignore", 500, isDomain);
                continue;
            }
            if (typeof value === "object" && value) {
                const rule = spam[key];
                for (const [field, setting] of Object.entries(value))
                    if (field in rule && setting !== undefined)
                        rule[field] = setting;
            }
            else
                spam[key] = value;
        }
    }
    if (body.raids) {
        const safety = guild.safety;
        for (const [key, value] of Object.entries(body.raids))
            if (key in safety && key !== "harmfulLinkDomains" && value !== undefined)
                safety[key] = value;
    }
    await util_1.Config.set({ automod, register, user, guild });
    res.json((0, index_1.pickAutomodSettings)());
});
exports.default = router;
//# sourceMappingURL=settings.js.map