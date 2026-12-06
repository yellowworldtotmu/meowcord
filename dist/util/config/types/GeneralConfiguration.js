"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneralConfiguration = void 0;
const util_1 = require("@spacebar/util");
const ClientConfiguration_1 = require("./ClientConfiguration");
class GeneralConfiguration {
    instanceName = ClientConfiguration_1.DEFAULT_INSTANCE_NAME;
    serverName = null;
    instanceDescription = null;
    frontPage = null;
    tosPage = null;
    privacyPage = null;
    guidelinesPage = null;
    correspondenceEmail = null;
    correspondenceUserID = null;
    image = null;
    instanceId = util_1.Snowflake.generate();
}
exports.GeneralConfiguration = GeneralConfiguration;
//# sourceMappingURL=GeneralConfiguration.js.map