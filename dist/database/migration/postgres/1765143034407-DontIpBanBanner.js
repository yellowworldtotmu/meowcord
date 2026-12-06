"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DontIpBanBanner1765143034407 = void 0;
class DontIpBanBanner1765143034407 {
    name = "DontIpBanBanner1765143034407";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "bans" ALTER COLUMN "ip" DROP NOT NULL`);
        await queryRunner.query(`UPDATE "bans" SET "ip" = NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`UPDATE "bans" SET "ip" = '0.0.0.0' WHERE "ip" IS NULL`);
        await queryRunner.query(`ALTER TABLE "bans" ALTER COLUMN "ip" SET NOT NULL`);
    }
}
exports.DontIpBanBanner1765143034407 = DontIpBanBanner1765143034407;
//# sourceMappingURL=1765143034407-DontIpBanBanner.js.map