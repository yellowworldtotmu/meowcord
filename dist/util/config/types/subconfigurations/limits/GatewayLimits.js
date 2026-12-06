"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GatewayLimits = void 0;
class GatewayLimits {
    retainedDispatchBytes = 1024 * 1024 * 1024;
    retainedDispatchBytesPerUser = 64 * 1024 * 1024;
    pendingConnectionsPerIp = 50;
}
exports.GatewayLimits = GatewayLimits;
//# sourceMappingURL=GatewayLimits.js.map