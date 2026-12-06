"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemberFlags1772404321400 = void 0;
class MemberFlags1772404321400 {
    name = "MemberFlags1772404321400";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" ADD "flags" integer NOT NULL DEFAULT '0'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "flags"`);
    }
}
exports.MemberFlags1772404321400 = MemberFlags1772404321400;
//# sourceMappingURL=1772404321400-MemberFlags.js.map