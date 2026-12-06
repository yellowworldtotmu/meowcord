"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultIdentityBlockedTerms = void 0;
exports.normalizeIdentityName = normalizeIdentityName;
exports.isIdentityNameBlocked = isIdentityNameBlocked;
exports.identityBlockedTerm = identityBlockedTerm;
exports.onIdentityNameBlocked = onIdentityNameBlocked;
exports.findIdentityNameBlock = findIdentityNameBlock;
exports.assertIdentityNameAllowed = assertIdentityNameAllowed;
const Config_1 = require("./Config");
const FieldError_1 = require("./FieldError");
const SlurMatcher_1 = require("./SlurMatcher");
exports.defaultIdentityBlockedTerms = ["nigger", "nigga", "faggot", "fag", "kike", "chink", "spic", "wetback", "tranny"];
const substitutions = {
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "@": "a",
    $: "s",
};
function normalizeIdentityName(value) {
    return value
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\p{Cf}/gu, "")
        .replace(/[013457@$]/g, (character) => substitutions[character]);
}
function isIdentityNameBlocked(value, terms = exports.defaultIdentityBlockedTerms) {
    return identityBlockedTerm(value, terms) !== null;
}
function identityBlockedTerm(value, terms = exports.defaultIdentityBlockedTerms) {
    const variants = [
        value
            .normalize("NFKC")
            .toLowerCase()
            .replace(/\p{Cf}/gu, ""),
        normalizeIdentityName(value),
    ];
    return (terms.slice(0, 256).find((term) => {
        const normalizedTerm = normalizeIdentityName(term.trim());
        if (!normalizedTerm || normalizedTerm.length > 64 || !/^[\p{L}\p{N}]+$/u.test(normalizedTerm))
            return false;
        const pattern = Array.from(normalizedTerm)
            .map((character) => character.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
            .join("[\\p{P}\\p{Z}\\s]*");
        const matcher = new RegExp(`(?:^|[^\\p{L}])${pattern}(?:$|[^\\p{L}])`, "u");
        return variants.some((normalized) => matcher.test(normalized));
    }) ?? null);
}
let blockListener;
function onIdentityNameBlocked(listener) {
    blockListener = listener;
}
function findIdentityNameBlock(value) {
    const { user, automod } = Config_1.Config.get();
    const match = (0, SlurMatcher_1.matchAutomod)(value, {
        slurs: automod?.slurs?.enabled !== false,
        softA: automod?.slurs?.includeSoftA,
        wordLists: automod?.policies?.wordLists?.enabled === false ? [] : (automod?.wordLists ?? []),
        allowList: automod?.allowList ?? [],
        names: true,
    });
    if (match)
        return { rule: match.rule, term: match.term ?? null, matched: match.matched, list: match.list ? { id: match.list.id, name: match.list.name } : null };
    const term = identityBlockedTerm(value, user.identityBlockedTerms ?? exports.defaultIdentityBlockedTerms);
    return term ? { rule: "name_blocklist", term, matched: null, list: null } : null;
}
function assertIdentityNameAllowed(value, field = "username", actor = {}) {
    if (!value)
        return;
    const block = findIdentityNameBlock(value);
    if (!block)
        return;
    try {
        blockListener?.({ value, field, actor, ...block });
    }
    catch (error) {
        console.error("[Automod] couldn't record a blocked name", error);
    }
    throw (0, FieldError_1.FieldErrors)({
        [field]: {
            code: "NAME_NOT_ALLOWED",
            message: "Choose a different name. This name is not allowed on this instance.",
        },
    });
}
//# sourceMappingURL=IdentityModeration.js.map