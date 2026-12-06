"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Pomelo = void 0;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
exports.Pomelo = {
    validate(username) {
        if (username.length < 2 || username.length > 32)
            throw (0, util_1.FieldErrors)({
                username: { code: "BASE_TYPE_BAD_LENGTH", message: "Must be between 2 and 32 in length." },
            });
        if (!/^[a-z0-9_.]+$/.test(username) || username.includes(".."))
            throw (0, util_1.FieldErrors)({
                username: {
                    code: "USERNAME_INVALID_CHARACTERS",
                    message: "Username can only contain lowercase letters, numbers, underscores and periods, without consecutive periods.",
                },
            });
    },
    taken(username, except) {
        return database_1.User.isUsernameTaken(username, except);
    },
    suggest(base) {
        return database_1.User.suggestUsername(base ?? "");
    },
};
//# sourceMappingURL=pomelo.js.map