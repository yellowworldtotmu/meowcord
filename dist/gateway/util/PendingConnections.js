"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pendingConnections = void 0;
exports.admitPendingConnection = admitPendingConnection;
exports.settlePendingConnection = settlePendingConnection;
const pendingByAddress = new Map();
const pendingSockets = new WeakMap();
const pendingConnections = (address) => pendingByAddress.get(address) ?? 0;
exports.pendingConnections = pendingConnections;
function admitPendingConnection(socket, address, limit) {
    if (!address || limit <= 0)
        return true;
    const count = (0, exports.pendingConnections)(address);
    if (count >= limit)
        return false;
    pendingByAddress.set(address, count + 1);
    pendingSockets.set(socket, address);
    return true;
}
function settlePendingConnection(socket) {
    const address = pendingSockets.get(socket);
    if (address === undefined)
        return;
    pendingSockets.delete(socket);
    const remaining = (0, exports.pendingConnections)(address) - 1;
    if (remaining > 0)
        pendingByAddress.set(address, remaining);
    else
        pendingByAddress.delete(address);
}
//# sourceMappingURL=PendingConnections.js.map