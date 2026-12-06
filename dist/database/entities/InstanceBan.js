"use strict";
var InstanceBan_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstanceBan = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const PublicNetwork_1 = require("../../util/util/networking/PublicNetwork");
const Cloudflare_1 = require("../../util/util/networking/Cloudflare");
let InstanceBan = class InstanceBan extends BaseClass_1.BaseClass {
    static { InstanceBan_1 = this; }
    created_at = new Date();
    reason;
    user_id;
    fingerprint;
    ip_address;
    // chain of trust type tracking
    is_allowlisted = false;
    is_from_other_instance_ban = false;
    origin_instance_ban_id;
    origin_instance_ban;
    static sharedAddress(ipAddress) {
        return !!ipAddress && ((0, PublicNetwork_1.isPrivateAddress)(ipAddress) || (0, Cloudflare_1.isCloudflareAddress)(ipAddress));
    }
    static matching(opts) {
        const optionalChecks = [];
        if (opts?.userId)
            optionalChecks.push({ user_id: opts.userId });
        if (opts?.ipAddress && !InstanceBan_1.sharedAddress(opts.ipAddress))
            optionalChecks.push({ ip_address: opts.ipAddress });
        if (opts?.fingerprint)
            optionalChecks.push({ fingerprint: opts.fingerprint });
        return optionalChecks;
    }
    static spreadReason(origin) {
        if (origin.ip_address)
            return `Used the banned address ${origin.ip_address}, ban ${origin.id}`;
        if (origin.user_id)
            return `Shared an address or browser with the banned account ${origin.user_id}, ban ${origin.id}`;
        return `Used a browser that a banned account used, ban ${origin.id}`;
    }
    static SPREAD_ADDRESS_MS = 7 * 24 * 60 * 60 * 1000;
    static live(ban, now = Date.now()) {
        if (ban.is_allowlisted)
            return false;
        if (!ban.is_from_other_instance_ban || (!ban.ip_address && !ban.fingerprint))
            return true;
        return now - new Date(ban.created_at).getTime() < InstanceBan_1.SPREAD_ADDRESS_MS;
    }
    static async hasInstanceBans(opts) {
        const where = InstanceBan_1.matching(opts);
        if (!where.length)
            return false;
        const bans = await InstanceBan_1.find({ where });
        return bans.some((ban) => InstanceBan_1.live(ban));
    }
    static async findInstanceBans(opts) {
        const where = InstanceBan_1.matching(opts);
        const instanceBans = where.length ? await InstanceBan_1.find({ where }) : [];
        const active = instanceBans.filter((ban) => InstanceBan_1.live(ban));
        const banReasons = [];
        for (const ban of active) {
            if (opts?.fingerprint && ban.fingerprint === opts.fingerprint)
                banReasons.push("fingerprint");
            if (opts?.ipAddress && ban.ip_address === opts.ipAddress)
                banReasons.push("ipAddress");
            if (opts?.userId && ban.user_id === opts?.userId)
                banReasons.push("userId");
        }
        const origin = active.find((ban) => !ban.is_from_other_instance_ban);
        if (!opts.propagateBan || !origin)
            return banReasons;
        const spread = (fields) => InstanceBan_1.create({ ...fields, reason: InstanceBan_1.spreadReason(origin), is_from_other_instance_ban: true, origin_instance_ban: origin }).save();
        await Promise.all([
            opts?.fingerprint && !instanceBans.some((b) => b.fingerprint === opts.fingerprint) ? spread({ user_id: opts.userId, fingerprint: opts.fingerprint }) : null,
            opts?.userId && !instanceBans.some((b) => b.user_id === opts.userId) ? spread({ user_id: opts.userId }) : null,
        ]);
        return banReasons;
    }
};
exports.InstanceBan = InstanceBan;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    (0, typeorm_1.CreateDateColumn)(),
    tslib_1.__metadata("design:type", Date)
], InstanceBan.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], InstanceBan.prototype, "reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_instance_ban_user_id", { type: "hash" }),
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], InstanceBan.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_instance_ban_fingerprint", { type: "hash" }),
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], InstanceBan.prototype, "fingerprint", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_instance_ban_ip_address", { type: "hash" }),
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], InstanceBan.prototype, "ip_address", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], InstanceBan.prototype, "is_allowlisted", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], InstanceBan.prototype, "is_from_other_instance_ban", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], InstanceBan.prototype, "origin_instance_ban_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "origin_instance_ban_id",
        foreignKeyConstraintName: "FK_origin_instance_ban_id",
    }),
    (0, typeorm_1.ManyToOne)(() => InstanceBan_1, { nullable: true, onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", InstanceBan_1)
], InstanceBan.prototype, "origin_instance_ban", void 0);
exports.InstanceBan = InstanceBan = InstanceBan_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "instance_bans",
    })
], InstanceBan);
//# sourceMappingURL=InstanceBan.js.map