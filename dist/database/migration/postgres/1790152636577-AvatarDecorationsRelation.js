"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvatarDecorationsRelation1790152636577 = void 0;
class AvatarDecorationsRelation1790152636577 {
    name = "AvatarDecorationsRelation1790152636577";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatar_decoration_id" bigint`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_119117c066ad70abbe777d34f40" UNIQUE ("avatar_decoration_id")`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_user_avatar_decoration_id" FOREIGN KEY ("avatar_decoration_id") REFERENCES "avatar_decorations"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_user_avatar_decoration_id"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_119117c066ad70abbe777d34f40"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar_decoration_id"`);
    }
}
exports.AvatarDecorationsRelation1790152636577 = AvatarDecorationsRelation1790152636577;
//# sourceMappingURL=1790152636577-AvatarDecorationsRelation.js.map