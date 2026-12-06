"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Int8PrimaryKeysTemplates1776178642011 = void 0;
class Int8PrimaryKeysTemplates1776178642011 {
    name = "Int8PrimaryKeysTemplates1776178642011";
    async up(queryRunner) {
        await this.convertPks(queryRunner, "int8");
    }
    async down(queryRunner) {
        await this.convertPks(queryRunner, "varchar");
    }
    async convertPks(queryRunner, to) {
        // templates
        // -> guilds
        await queryRunner.query(`ALTER TABLE guilds DROP CONSTRAINT "FK_e2a2f873a64a5cf62526de42325";`); //template_id
        await queryRunner.query(`ALTER TABLE guilds ALTER COLUMN template_id TYPE ${to} USING template_id::${to}`);
        // and finally, cleanup
        await queryRunner.query(`ALTER TABLE templates ALTER COLUMN id TYPE ${to} USING id::${to};`);
        await queryRunner.query(`ALTER TABLE public.guilds ADD CONSTRAINT "FK_e2a2f873a64a5cf62526de42325" FOREIGN KEY (template_id) REFERENCES templates(id);`);
    }
}
exports.Int8PrimaryKeysTemplates1776178642011 = Int8PrimaryKeysTemplates1776178642011;
//# sourceMappingURL=1776178642011-Int8PrimaryKeysTemplates.js.map