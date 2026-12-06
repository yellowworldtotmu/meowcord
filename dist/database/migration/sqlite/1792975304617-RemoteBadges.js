"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoteBadges1792975304617 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class RemoteBadges1792975304617 {
    name = "RemoteBadges1792975304617";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "users", "remote_badges")))
            await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "remote_badges" text`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "users", "remote_badges"))
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "remote_badges"`);
    }
}
exports.RemoteBadges1792975304617 = RemoteBadges1792975304617;
//# sourceMappingURL=1792975304617-RemoteBadges.js.map