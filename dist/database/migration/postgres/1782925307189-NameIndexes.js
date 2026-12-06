"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NameIndexes1782925307189 = void 0;
class NameIndexes1782925307189 {
    name = "NameIndexes1782925307189";
    async up(queryRunner) {
        await queryRunner.query(`ALTER INDEX "instance_bans_fingerprint_idx" RENAME TO "IDX_instance_ban_fingerprint"`);
        await queryRunner.query(`ALTER INDEX "instance_bans_ip_address_idx" RENAME TO "IDX_instance_ban_ip_address"`);
        await queryRunner.query(`ALTER INDEX "instance_bans_user_id_idx" RENAME TO "IDX_instance_ban_user_id"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER INDEX "IDX_instance_ban_fingerprint" RENAME TO "instance_bans_fingerprint_idx"`);
        await queryRunner.query(`ALTER INDEX "IDX_instance_ban_ip_address" RENAME TO "instance_bans_ip_address_idx"`);
        await queryRunner.query(`ALTER INDEX "IDX_instance_ban_user_id" RENAME TO "instance_bans_user_id_idx"`);
    }
}
exports.NameIndexes1782925307189 = NameIndexes1782925307189;
//# sourceMappingURL=1782925307189-NameIndexes.js.map