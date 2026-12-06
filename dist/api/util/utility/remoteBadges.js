"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRIDE_FLAGS = void 0;
exports.localProfileBadges = localProfileBadges;
exports.homeBadges = homeBadges;
exports.cleanRemoteBadges = cleanRemoteBadges;
exports.storeRemoteBadges = storeRemoteBadges;
exports.remoteBadgeView = remoteBadgeView;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const badgeSettings_1 = require("./badgeSettings");
const federationMedia_1 = require("./federationMedia");
const prideBadges_1 = require("./prideBadges");
const profile_1 = require("./profile");
const staffBadge_1 = require("./staffBadge");
exports.PRIDE_FLAGS = new Set(prideBadges_1.PRIDE_BADGES.map((badge) => badge.slug));
const RESERVED_TTL = 60_000;
let reserved = null;
const localBadges = () => {
    if (!reserved || Date.now() - reserved.at > RESERVED_TTL) {
        const value = database_1.Badge.find({ select: { id: true, icon: true } }).then((rows) => ({
            ids: new Set(rows.map((row) => row.id)),
            icons: new Set([...rows.map((row) => row.icon), ...prideBadges_1.PRIDE_BADGES.map((badge) => badge.icon)]),
        }));
        reserved = { at: Date.now(), value };
        value.catch(() => {
            reserved = null;
        });
    }
    return reserved.value;
};
async function localProfileBadges(user) {
    const shadow = !!user.federated_instance;
    const ids = (user.badge_ids ?? []).filter((id) => !shadow || id !== staffBadge_1.STAFF_BADGE_ID);
    const badges = ids.length ? await database_1.Badge.find({ where: { id: (0, typeorm_1.In)(ids) } }) : [];
    const role = shadow || user.badge_ids?.includes(staffBadge_1.STAFF_BADGE_ID) ? null : (0, util_1.staffBadgeRole)(user.id, await (0, util_1.loadStaffRoles)());
    if (role) {
        const staffBadge = await (0, staffBadge_1.ensureStaffBadge)();
        badges.unshift({ id: `staff-role-${role.id}`, description: `${(0, util_1.instanceName)()} ${role.name}`, icon: staffBadge.icon, link: staffBadge.link });
    }
    badges.push(...(0, prideBadges_1.prideBadges)(user.pride_badges));
    return badges.filter((badge) => !(0, profile_1.isSubscriptionBadge)(badge));
}
async function homeBadges(user_id) {
    const user = await database_1.User.findOne({ where: { id: user_id }, select: { id: true, badge_ids: true, pride_badges: true, federated_instance: true, account_preferences: true } });
    if (!user || user.federated_instance)
        return [];
    const cdn = (0, federationMedia_1.homeCdnBase)();
    if (!cdn)
        return [];
    const pride = new Map(prideBadges_1.PRIDE_BADGES.map((badge) => [badge.id, badge.slug]));
    const wire = [];
    for (const badge of (0, badgeSettings_1.arrangeBadges)(await localProfileBadges(user), (0, badgeSettings_1.badgeSettings)(user)).visible) {
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(badge.icon))
            continue;
        const flag = pride.get(badge.id);
        const role = badge.id.startsWith("staff-role-");
        const id = flag ? `pride-${flag}` : role ? `role-${badge.id.slice("staff-role-".length)}` : `badge-${badge.id}`;
        wire.push({
            id: id.slice(0, 64),
            description: badge.description.slice(0, util_1.MAX_REMOTE_BADGE_DESCRIPTION),
            icon: `${cdn}/badge-icons/${badge.icon}.png`,
            ...(flag && { pride_flag: flag }),
            ...((role || badge.id === staffBadge_1.STAFF_BADGE_ID) && { staff: true }),
        });
        if (wire.length >= util_1.MAX_REMOTE_BADGES)
            break;
    }
    return wire;
}
async function cleanRemoteBadges(instance, raw) {
    const source = await (0, federationMedia_1.federatedInstance)(instance);
    if (!source)
        return [];
    const { ids, icons } = await localBadges();
    return (0, util_1.sanitizeRemoteBadges)(raw, { origin: source.url, prideFlags: exports.PRIDE_FLAGS, reserved: (id) => ids.has(id), reservedIcon: (icon) => icons.has(icon) });
}
async function storeRemoteBadges(local_id, instance, raw) {
    const badges = await cleanRemoteBadges(instance, raw);
    const row = await database_1.User.findOne({ where: { id: local_id }, select: { id: true, federated_instance: true, remote_badges: true } });
    if (!row || row.federated_instance !== instance)
        return;
    if (JSON.stringify(row.remote_badges ?? null) === JSON.stringify(badges))
        return;
    await database_1.User.update({ id: local_id }, { remote_badges: badges });
}
function remoteBadgeView(instance, stored) {
    const cdn = (0, federationMedia_1.homeCdnBase)();
    const pride = new Map(prideBadges_1.PRIDE_BADGES.map((badge) => [badge.slug, badge]));
    return (0, util_1.readStoredBadges)(stored, exports.PRIDE_FLAGS).map((badge, index) => {
        const flag = badge.kind === "pride" ? pride.get(badge.pride_flag) : undefined;
        const description = flag ? flag.description : badge.description;
        return {
            id: `remote-${index}`,
            kind: badge.kind,
            description: (0, util_1.remoteBadgeTooltip)({ kind: badge.kind, description }, instance),
            label: badge.kind === "staff" ? `Staff on ${instance}` : null,
            icon_url: flag
                ? `${cdn}/badge-icons/${flag.icon}.png`
                : badge.kind === "badge" && badge.icon
                    ? (0, util_1.federationMediaUrl)(cdn, instance, `/badge-icons/${badge.icon}.png`)
                    : null,
        };
    });
}
//# sourceMappingURL=remoteBadges.js.map