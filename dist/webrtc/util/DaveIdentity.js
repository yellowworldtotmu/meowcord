"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.daveIds = void 0;
exports.daveIdOf = daveIdOf;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const U64_LIMIT = 1n << 64n;
async function daveIdOf(user_id) {
    const user = await database_1.User.findOne({ where: { id: user_id }, select: { id: true, federated_instance: true } });
    if (!user?.federated_instance)
        return user_id;
    const row = await database_1.FederatedObject.findOne({ where: { local_id: user_id }, select: { canonical: true, local_id: true } });
    const canonical = (0, util_1.parseCanonicalId)(row?.canonical);
    if (!canonical || canonical.instance !== user.federated_instance || BigInt(canonical.id) >= U64_LIMIT)
        return null;
    return BigInt(canonical.id).toString();
}
const daveIds = (sockets, receiver) => {
    const entries = sockets.flatMap((socket) => socket.daveId && (receiver.federation || socket.daveId !== socket.user_id) ? [{ user_id: socket.user_id, dave: socket.daveId }] : []);
    return entries.length ? { meowcord_dave: entries } : {};
};
exports.daveIds = daveIds;
//# sourceMappingURL=DaveIdentity.js.map