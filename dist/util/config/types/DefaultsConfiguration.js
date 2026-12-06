"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultsConfiguration = void 0;
const defaults_1 = require("./subconfigurations/defaults");
class DefaultsConfiguration {
    guild = new defaults_1.GuildDefaults();
    user = new defaults_1.UserDefaults();
}
exports.DefaultsConfiguration = DefaultsConfiguration;
//# sourceMappingURL=DefaultsConfiguration.js.map