"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Int8PrimaryKeysWebhooks1776178642013 = void 0;
class Int8PrimaryKeysWebhooks1776178642013 {
    name = "Int8PrimaryKeysWebhooks1776178642013";
    async up(queryRunner) {
        await this.convertPks(queryRunner, "int8");
    }
    async down(queryRunner) {
        await this.convertPks(queryRunner, "varchar");
    }
    async convertPks(queryRunner, to) {
        // webhooks
        // -> messages
        await queryRunner.query(`ALTER TABLE messages DROP CONSTRAINT "FK_f83c04bcf1df4e5c0e7a52ed348";`); //webhook_id
        await queryRunner.query(`ALTER TABLE messages ALTER COLUMN webhook_id TYPE ${to} USING webhook_id::${to}`);
        // and finally, cleanup
        await queryRunner.query(`ALTER TABLE webhooks ALTER COLUMN id TYPE ${to} USING id::${to};`);
        await queryRunner.query(`ALTER TABLE public.messages ADD CONSTRAINT "FK_f83c04bcf1df4e5c0e7a52ed348" FOREIGN KEY (webhook_id) REFERENCES webhooks(id);`);
    }
}
exports.Int8PrimaryKeysWebhooks1776178642013 = Int8PrimaryKeysWebhooks1776178642013;
//# sourceMappingURL=1776178642013-Int8PrimaryKeysWebhooks.js.map