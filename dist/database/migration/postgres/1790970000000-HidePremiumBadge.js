"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HidePremiumBadge1790970000000 = void 0;
class HidePremiumBadge1790970000000 {
    name = "HidePremiumBadge1790970000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "hide_premium_badge" boolean NOT NULL DEFAULT false`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "hide_premium_badge"`);
    }
}
exports.HidePremiumBadge1790970000000 = HidePremiumBadge1790970000000;
//# sourceMappingURL=1790970000000-HidePremiumBadge.js.map