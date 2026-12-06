"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StringLengthOutOfBoundsException = void 0;
exports.trimSpecial = trimSpecial;
exports.normalizeLineEndings = normalizeLineEndings;
exports.capitalize = capitalize;
exports.centerString = centerString;
exports.stringGlobToRegexp = stringGlobToRegexp;
exports.stringCheckLength = stringCheckLength;
exports.generateCode = generateCode;
const Regex_1 = require("@spacebar/util/util/Regex");
const extensions_1 = require("@spacebar/extensions");
function trimSpecial(str) {
    if (!str)
        return "";
    return str.replace(Regex_1.SPECIAL_CHAR, "").trim();
}
function normalizeLineEndings(str) {
    if (!str)
        return "";
    return str.replace(/\r\n?/g, "\n");
}
/**
 * Capitalizes the first letter of a string.
 * @param str The string to capitalize.
 * @returns The capitalized string.
 */
function capitalize(str) {
    if (!str)
        return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
}
function centerString(str, len) {
    const pad = len - str.length;
    const padLeft = Math.floor(pad / 2) + str.length;
    return str.padStart(padLeft).padEnd(len);
}
function stringGlobToRegexp(str, flags) {
    // Convert simple wildcard patterns to regex
    const escaped = str.replace(".", "\\.").replace("?", ".").replace("*", ".*");
    return new RegExp(escaped, flags);
}
// TODO: use exception type
function stringCheckLength(str, min, max, key) {
    if (str.length < min || str.length > max) {
        throw new StringLengthOutOfBoundsException({
            key,
            min,
            max,
            value: str,
        });
    }
}
function generateCode() {
    return (0, extensions_1.ntob)(Date.now() + extensions_1.Random.nextInt(0, 10000));
}
class StringLengthOutOfBoundsException extends RangeError {
    min;
    max;
    key;
    value;
    constructor(opts) {
        super(`String ${opts.key} must be between ${opts.min} and ${opts.max} characters`);
        Object.assign(this, opts);
    }
}
exports.StringLengthOutOfBoundsException = StringLengthOutOfBoundsException;
//# sourceMappingURL=String.js.map