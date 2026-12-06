"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LastPinTimestampAsDate1771997061671 = void 0;
class LastPinTimestampAsDate1771997061671 {
    name = "LastPinTimestampAsDate1771997061671";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" DROP COLUMN "last_pin_timestamp"`);
        await queryRunner.query(`ALTER TABLE "channels" ADD "last_pin_timestamp" TIMESTAMP WITH TIME ZONE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" DROP COLUMN "last_pin_timestamp"`);
        await queryRunner.query(`ALTER TABLE "channels" ADD "last_pin_timestamp" integer`);
    }
}
exports.LastPinTimestampAsDate1771997061671 = LastPinTimestampAsDate1771997061671;
//# sourceMappingURL=1771997061671-LastPinTimestampAsDate.js.map