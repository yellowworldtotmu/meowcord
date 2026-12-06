"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Int8PrimaryKeysInstanceBans1776178642004 = void 0;
class Int8PrimaryKeysInstanceBans1776178642004 {
    name = "Int8PrimaryKeysInstanceBans1776178642004";
    async up(queryRunner) {
        await this.convertPks(queryRunner, "int8");
    }
    async down(queryRunner) {
        await this.convertPks(queryRunner, "varchar");
    }
    async convertPks(queryRunner, to) {
        // instance_bans
        // -> instance_bans
        await queryRunner.query(`ALTER TABLE instance_bans DROP CONSTRAINT "FK_0b02d18d0d830f160c921192a30";`); //origin_instance_ban_id
        await queryRunner.query(`ALTER TABLE instance_bans ALTER COLUMN origin_instance_ban_id TYPE ${to} USING origin_instance_ban_id::${to}`);
        // and finally, cleanup
        await queryRunner.query(`ALTER TABLE instance_bans ALTER COLUMN id TYPE ${to} USING id::${to};`);
        await queryRunner.query(`ALTER TABLE instance_bans ADD CONSTRAINT "FK_0b02d18d0d830f160c921192a30" FOREIGN KEY (origin_instance_ban_id) REFERENCES instance_bans(id) ON DELETE SET NULL;`);
    }
}
exports.Int8PrimaryKeysInstanceBans1776178642004 = Int8PrimaryKeysInstanceBans1776178642004;
//# sourceMappingURL=1776178642004-Int8PrimaryKeysInstanceBans.js.map