"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationCommandsOptionsDefault1761209437070 = void 0;
class ApplicationCommandsOptionsDefault1761209437070 {
    name = "ApplicationCommandsOptionsDefault1761209437070";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "application_commands" SET "options" = '[]' WHERE "options" IS NULL`);
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "options" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "options" SET DEFAULT '[]'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "options" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "options" DROP NOT NULL`);
    }
}
exports.ApplicationCommandsOptionsDefault1761209437070 = ApplicationCommandsOptionsDefault1761209437070;
//# sourceMappingURL=1761209437070-application-commands-options-default.js.map