"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GIF_QUERY_LIMITS = exports.tooLong = void 0;
exports.assertMaxLength = assertMaxLength;
exports.assertMaxLengths = assertMaxLengths;
const FieldError_1 = require("@spacebar/util/util/FieldError");
const tooLong = (field, max) => (0, FieldError_1.FieldErrors)({ [field]: { code: "BASE_TYPE_BAD_LENGTH", message: `Must be ${max} or fewer in length.` } });
exports.tooLong = tooLong;
function assertMaxLength(field, value, max, maxItems = 1) {
    const values = Array.isArray(value) ? value : [value];
    if (values.length > maxItems)
        throw (0, FieldError_1.FieldErrors)({ [field]: { code: "BASE_TYPE_BAD_LENGTH", message: `Must have ${maxItems} or fewer values.` } });
    if (values.some((entry) => typeof entry === "string" && entry.length > max))
        throw (0, exports.tooLong)(field, max);
}
function assertMaxLengths(source, limits) {
    if (!source || typeof source !== "object")
        return;
    for (const [field, max] of Object.entries(limits))
        assertMaxLength(field, source[field], max);
}
exports.GIF_QUERY_LIMITS = { q: 200, locale: 16, media_format: 32, provider: 32 };
//# sourceMappingURL=inputCaps.js.map