"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivitySchema = void 0;
exports.ActivitySchema = {
    $afk: Boolean,
    status: String,
    $activities: [Object],
    $since: Number, // unix time (in milliseconds) of when the client went idle, or null if the client is not idle
};
//# sourceMappingURL=ActivitySchema.js.map