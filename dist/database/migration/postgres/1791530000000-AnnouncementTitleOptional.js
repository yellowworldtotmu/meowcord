"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnnouncementTitleOptional1791530000000 = void 0;
class AnnouncementTitleOptional1791530000000 {
    name = "AnnouncementTitleOptional1791530000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "announcements" ALTER COLUMN "title" DROP NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`UPDATE "announcements" SET "title" = '' WHERE "title" IS NULL`);
        await queryRunner.query(`ALTER TABLE "announcements" ALTER COLUMN "title" SET NOT NULL`);
    }
}
exports.AnnouncementTitleOptional1791530000000 = AnnouncementTitleOptional1791530000000;
//# sourceMappingURL=1791530000000-AnnouncementTitleOptional.js.map