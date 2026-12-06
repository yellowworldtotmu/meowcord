"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChannelStatus1772404321401 = void 0;
class ChannelStatus1772404321401 {
    name = "ChannelStatus1772404321401";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" ADD "status" text NULL;`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" DROP COLUMN "status"`);
    }
}
exports.ChannelStatus1772404321401 = ChannelStatus1772404321401;
//# sourceMappingURL=1772404321401-ChannelStatus.js.map