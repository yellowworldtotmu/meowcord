"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changedOverwriteBits = changedOverwriteBits;
exports.assertOverwriteChanges = assertOverwriteChanges;
const util_1 = require("@spacebar/util");
const bits = (value) => {
    try {
        return BigInt(value || "0");
    }
    catch {
        throw util_1.DiscordApiErrors.INVALID_FORM_BODY;
    }
};
function changedOverwriteBits(before = [], after = []) {
    const previous = new Map(before.map((overwrite) => [overwrite.id, overwrite]));
    const next = new Map(after.map((overwrite) => [overwrite.id, overwrite]));
    let changed = 0n;
    for (const id of new Set([...previous.keys(), ...next.keys()])) {
        const old = previous.get(id);
        const now = next.get(id);
        changed |= (bits(old?.allow) ^ bits(now?.allow)) | (bits(old?.deny) ^ bits(now?.deny));
    }
    return changed;
}
function assertOverwriteChanges(permission, before, after, requireManageRoles) {
    const changed = changedOverwriteBits(before, after);
    if (!changed)
        return;
    if (requireManageRoles)
        permission.hasThrow("MANAGE_ROLES");
    if (permission.has("ADMINISTRATOR"))
        return;
    if (changed & (util_1.Permissions.FLAGS.MANAGE_ROLES | ~permission.bitfield))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
}
//# sourceMappingURL=channelOverwrites.js.map