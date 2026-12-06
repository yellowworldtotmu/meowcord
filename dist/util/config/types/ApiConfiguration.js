"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiConfiguration = void 0;
const EndpointConfiguration_1 = require("./EndpointConfiguration");
class ApiConfiguration extends EndpointConfiguration_1.EndpointConfiguration {
    defaultVersion = "9";
    activeVersions = ["6", "7", "8", "9"];
}
exports.ApiConfiguration = ApiConfiguration;
//# sourceMappingURL=ApiConfiguration.js.map