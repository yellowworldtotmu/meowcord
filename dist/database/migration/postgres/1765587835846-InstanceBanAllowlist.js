"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstanceBanAllowlist1765587835846 = void 0;
class InstanceBanAllowlist1765587835846 {
    name = "InstanceBanAllowlist1765587835846";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "instance_bans" ADD "is_allowlisted" boolean NOT NULL DEFAULT false`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "instance_bans" DROP COLUMN "is_allowlisted"`);
    }
}
exports.InstanceBanAllowlist1765587835846 = InstanceBanAllowlist1765587835846;
//# sourceMappingURL=1765587835846-InstanceBanAllowlist.js.map