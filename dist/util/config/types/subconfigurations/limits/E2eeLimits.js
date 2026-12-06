"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeLimits = void 0;
class E2eeLimits {
    trustServerByDefault = true;
    maxEnvelopeBytes = 64 * 1024;
    maxEnvelopeDevices = 256;
    pendingDeviceTtlHours = 7 * 24;
    deviceRegistrationsPerHour = 30;
    deviceUpdatesPerHour = 60;
    keyQueriesPerMinute = 60;
}
exports.E2eeLimits = E2eeLimits;
//# sourceMappingURL=E2eeLimits.js.map