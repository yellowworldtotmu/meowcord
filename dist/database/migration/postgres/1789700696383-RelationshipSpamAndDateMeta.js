"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RelationshipSpamAndDateMeta1789700696383 = void 0;
class RelationshipSpamAndDateMeta1789700696383 {
    name = "RelationshipSpamAndDateMeta1789700696383";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "relationships" ADD "user_ignored" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "relationships" ADD "note" character varying`);
        await queryRunner.query(`ALTER TABLE "relationships" ADD "stranger_request" boolean`);
        await queryRunner.query(`ALTER TABLE "relationships" ADD "is_spam_request" boolean`);
        await queryRunner.query(`ALTER TABLE "relationships" ADD "since" TIMESTAMP WITH TIME ZONE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "relationships" DROP COLUMN "since"`);
        await queryRunner.query(`ALTER TABLE "relationships" DROP COLUMN "is_spam_request"`);
        await queryRunner.query(`ALTER TABLE "relationships" DROP COLUMN "stranger_request"`);
        await queryRunner.query(`ALTER TABLE "relationships" DROP COLUMN "note"`);
        await queryRunner.query(`ALTER TABLE "relationships" DROP COLUMN "user_ignored"`);
    }
}
exports.RelationshipSpamAndDateMeta1789700696383 = RelationshipSpamAndDateMeta1789700696383;
//# sourceMappingURL=1789700696383-RelationshipSpamAndDateMeta.js.map