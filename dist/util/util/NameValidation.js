"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidateName = ValidateName;
const Config_1 = require("./Config");
const FieldError_1 = require("./FieldError");
const HTTPError_1 = require("lambert-server/HTTPError");
function ValidateName(name, minLength = 2, maxLength) {
    const check_username = name.replace(/\s/g, "");
    if (!check_username) {
        throw (0, FieldError_1.FieldErrors)({
            username: {
                code: "BASE_TYPE_REQUIRED",
                message: "common:field.BASE_TYPE_REQUIRED",
            },
        });
    }
    const general = Config_1.Config.get();
    const maxUsername = maxLength ?? general.limits.user.maxUsername;
    if (check_username.length > maxUsername || check_username.length < minLength) {
        throw (0, FieldError_1.FieldErrors)({
            username: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Must be between ${minLength} and ${maxUsername} in length.`,
            },
        });
    }
    const { blockedContains, blockedEquals } = general.user;
    for (const word of blockedContains) {
        if (name.toLowerCase().includes(word)) {
            throw new HTTPError_1.HTTPError(`Username cannot contain "${word}"`, 400);
        }
    }
    for (const word of blockedEquals) {
        if (name.toLowerCase() === word) {
            throw new HTTPError_1.HTTPError(`Username cannot be "${word}"`, 400);
        }
    }
    return name;
}
//# sourceMappingURL=NameValidation.js.map