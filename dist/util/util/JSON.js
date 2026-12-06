"use strict";
// Discord.com sends ISO strings with +00:00 extension, not Z
// This causes issues with Python bot libs
Object.defineProperty(exports, "__esModule", { value: true });
exports.JSONReplacer = JSONReplacer;
exports.JSONStringify = JSONStringify;
function JSONReplacer(key, value) {
    if (this[key] instanceof Date) {
        return this[key].toISOString().replace("Z", "+00:00");
    }
    // erlpack encoding doesn't call json.stringify,
    // so our toJSON functions don't get called.
    // manually call it here
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    //@ts-ignore
    if (this?.[key]?.toJSON)
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        //@ts-ignore
        this[key] = this[key].toJSON();
    return value;
}
function discordDate() {
    return Number.isNaN(this.getTime()) ? null : this.toISOString().replace("Z", "+00:00");
}
function JSONStringify(value) {
    const toJSON = Date.prototype.toJSON;
    Date.prototype.toJSON = discordDate;
    try {
        return JSON.stringify(value);
    }
    finally {
        Date.prototype.toJSON = toJSON;
    }
}
//# sourceMappingURL=JSON.js.map