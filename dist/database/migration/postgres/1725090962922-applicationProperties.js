"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationProperties1725090962922 = void 0;
class ApplicationProperties1725090962922 {
    name = "ApplicationProperties1725090962922";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE applications ADD COLUMN guild_id TEXT NULL DEFAULT NULL");
        await queryRunner.query("ALTER TABLE applications ADD COLUMN custom_install_url TEXT NULL DEFAULT NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE applications DROP COLUMN guild_id");
        await queryRunner.query("ALTER TABLE applications DROP COLUMN custom_install_url");
    }
}
exports.ApplicationProperties1725090962922 = ApplicationProperties1725090962922;
//# sourceMappingURL=1725090962922-applicationProperties.js.map