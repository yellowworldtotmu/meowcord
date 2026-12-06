"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Capabilities = void 0;
const util_1 = require("@spacebar/util");
class Capabilities extends util_1.BitField {
    static FLAGS = {
        // Thanks, Opencord!
        // https://github.com/MateriiApps/OpenCord/blob/master/app/src/main/java/com/xinto/opencord/gateway/io/Capabilities.kt
        LAZY_USER_NOTES: (0, util_1.BitFlag)(0),
        NO_AFFINE_USER_IDS: (0, util_1.BitFlag)(1),
        VERSIONED_READ_STATES: (0, util_1.BitFlag)(2),
        VERSIONED_USER_GUILD_SETTINGS: (0, util_1.BitFlag)(3),
        DEDUPLICATE_USER_OBJECTS: (0, util_1.BitFlag)(4),
        PRIORITIZED_READY_PAYLOAD: (0, util_1.BitFlag)(5),
        MULTIPLE_GUILD_EXPERIMENT_POPULATIONS: (0, util_1.BitFlag)(6),
        NON_CHANNEL_READ_STATES: (0, util_1.BitFlag)(7),
        AUTH_TOKEN_REFRESH: (0, util_1.BitFlag)(8),
        USER_SETTINGS_PROTO: (0, util_1.BitFlag)(9),
        CLIENT_STATE_V2: (0, util_1.BitFlag)(10),
        PASSIVE_GUILD_UPDATE: (0, util_1.BitFlag)(11),
        AUTO_CALL_CONNECT: (0, util_1.BitFlag)(12),
        DEBOUNCE_MESSAGE_REACTIONS: (0, util_1.BitFlag)(13),
        PASSIVE_GUILD_UPDATE_V2: (0, util_1.BitFlag)(14),
        AUTO_LOBBY_CONNECT: (0, util_1.BitFlag)(16),
    };
    any = (capability) => super.any(capability);
    has = (capability) => super.has(capability);
}
exports.Capabilities = Capabilities;
//# sourceMappingURL=Capabilities.js.map