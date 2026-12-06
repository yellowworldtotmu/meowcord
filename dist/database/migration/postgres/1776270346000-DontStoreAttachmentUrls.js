"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DontStoreAttachmentUrls1776270346000 = void 0;
class DontStoreAttachmentUrls1776270346000 {
    name = "DontStoreAttachmentUrls1776270346000";
    async up(queryRunner) {
        await this.convertPks(queryRunner, "jsonb");
    }
    async down(queryRunner) {
        await this.convertPks(queryRunner, "varchar");
    }
    async convertPks(queryRunner, to) {
        await queryRunner.query(`ALTER TABLE attachments ADD channel_id int8 NULL;`);
        await queryRunner.query(`ALTER TABLE attachments ADD CONSTRAINT attachments_channels_fk FOREIGN KEY (channel_id) REFERENCES public.channels(id) ON DELETE CASCADE;`);
        await queryRunner.query(`UPDATE attachments att SET channel_id = (SELECT channel_id FROM messages WHERE id = att.message_id) WHERE message_id IS NOT NULL;`);
        await queryRunner.query(`ALTER TABLE attachments DROP COLUMN url;`);
        await queryRunner.query(`ALTER TABLE attachments DROP COLUMN proxy_url;`);
    }
}
exports.DontStoreAttachmentUrls1776270346000 = DontStoreAttachmentUrls1776270346000;
//# sourceMappingURL=1776270346000-DontStoreAttachmentUrls.js.map