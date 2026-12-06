"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientConfiguration = exports.DEFAULT_INSTANCE_NAME = void 0;
exports.DEFAULT_INSTANCE_NAME = "Meowcord";
class ClientConfiguration {
    useTestClient = true;
    instanceName = exports.DEFAULT_INSTANCE_NAME;
    icon = null;
    logo = null;
    helpUrl = null;
    activityApplicationHost = null;
    loadingTips = null;
    loadingSvg = null;
    experiments = {};
    userExperiments = {};
    guildExperiments = {};
    rolloutExperiments = {};
}
exports.ClientConfiguration = ClientConfiguration;
//# sourceMappingURL=ClientConfiguration.js.map