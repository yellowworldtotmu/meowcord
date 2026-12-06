"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CascadedBans1792946027519 = void 0;
class CascadedBans1792946027519 {
    name = "CascadedBans1792946027519";
    async up(queryRunner) {
        if (!(await queryRunner.hasTable("instance_bans")))
            return;
        const rows = await queryRunner.query(`SELECT "id", "origin_instance_ban_id", "is_from_other_instance_ban" FROM "instance_bans" WHERE "is_from_other_instance_ban" = true`);
        const spread = new Set(rows.map((row) => String(row.id)));
        const ids = rows
            .filter((row) => row.origin_instance_ban_id !== null && spread.has(String(row.origin_instance_ban_id)))
            .map((row) => String(row.id))
            .filter((id) => /^\d+$/.test(id));
        for (let i = 0; i < ids.length; i += 500)
            await queryRunner.query(`DELETE FROM "instance_bans" WHERE "id" IN (${ids.slice(i, i + 500).join(",")})`);
    }
    async down() { }
}
exports.CascadedBans1792946027519 = CascadedBans1792946027519;
//# sourceMappingURL=1792946027519-CascadedBans.js.map