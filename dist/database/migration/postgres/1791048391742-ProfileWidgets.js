"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileWidgets1791048391742 = void 0;
class ProfileWidgets1791048391742 {
    name = "ProfileWidgets1791048391742";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "profile_widgets" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "profile_widgets"`);
    }
}
exports.ProfileWidgets1791048391742 = ProfileWidgets1791048391742;
//# sourceMappingURL=1791048391742-ProfileWidgets.js.map