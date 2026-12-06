"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserFieldCaps = void 0;
exports.textLength = textLength;
exports.clampText = clampText;
exports.exceedsLength = exceedsLength;
exports.assertMaxLength = assertMaxLength;
exports.findOversizedField = findOversizedField;
const FieldError_1 = require("./FieldError");
exports.UserFieldCaps = {
    username: 32,
    globalName: 32,
    nick: 32,
    customStatusText: 128,
    customStatusEmojiName: 32,
    clientInfo: 128,
    memberQuery: 100,
    memberRequestNonce: 32,
    memberRequestUserIds: 100,
    guildSettingsBulk: 1000,
    widgetText: 256,
    widgetItems: 50,
};
function textLength(value) {
    return Array.from(value).length;
}
function clampText(value, max) {
    if (typeof value !== "string")
        return undefined;
    if (value.length <= max)
        return value;
    return Array.from(value).slice(0, max).join("");
}
function exceedsLength(value, max) {
    return typeof value === "string" && value.length > max && textLength(value) > max;
}
function assertMaxLength(field, value, max) {
    if (!exceedsLength(value, max))
        return;
    throw (0, FieldError_1.FieldErrors)({ [field]: { code: "BASE_TYPE_MAX_LENGTH", message: `Must be ${max} or fewer in length.` } });
}
function findOversizedField(value, maxText, maxItems, path = "", depth = 0) {
    if (typeof value === "string")
        return exceedsLength(value, maxText) ? path : null;
    if (!value || typeof value !== "object")
        return null;
    if (depth > 8)
        return path;
    const entries = Array.isArray(value) ? value.map((item, index) => [String(index), item]) : Object.entries(value);
    if (entries.length > maxItems)
        return path;
    for (const [key, item] of entries) {
        if (exceedsLength(key, maxText))
            return path;
        const found = findOversizedField(item, maxText, maxItems, path ? `${path}.${key}` : key, depth + 1);
        if (found !== null)
            return found;
    }
    return null;
}
//# sourceMappingURL=UserFieldCaps.js.map