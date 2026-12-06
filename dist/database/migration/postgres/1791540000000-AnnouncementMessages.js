"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnnouncementMessages1791540000000 = void 0;
class AnnouncementMessages1791540000000 {
    name = "AnnouncementMessages1791540000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "announcement_messages" ("message_id" bigint NOT NULL, "channel_id" bigint NOT NULL, "announcement_id" bigint NOT NULL, CONSTRAINT "PK_announcement_messages" PRIMARY KEY ("message_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_announcement_messages_announcement_id" ON "announcement_messages" ("announcement_id")`);
        await queryRunner.query(`ALTER TABLE "announcement_messages" ADD CONSTRAINT "FK_announcement_messages_message_id" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "announcement_messages" ADD CONSTRAINT "FK_announcement_messages_announcement_id" FOREIGN KEY ("announcement_id") REFERENCES "announcements"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "announcement_messages"`);
    }
}
exports.AnnouncementMessages1791540000000 = AnnouncementMessages1791540000000;
//# sourceMappingURL=1791540000000-AnnouncementMessages.js.map