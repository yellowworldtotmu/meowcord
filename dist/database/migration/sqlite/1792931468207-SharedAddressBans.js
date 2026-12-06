"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SharedAddressBans1792931468207 = void 0;
const PublicNetwork_1 = require("../../../util/util/networking/PublicNetwork");
class SharedAddressBans1792931468207 {
    name = "SharedAddressBans1792931468207";
    async up(queryRunner) {
        if (!(await queryRunner.hasTable("instance_bans")))
            return;
        const [table] = await queryRunner.query(`SELECT "sql" FROM "sqlite_master" WHERE "type" = 'table' AND "name" = 'instance_bans'`);
        if (String(table?.sql ?? "").includes("REL_0b02d18d0d830f160c921192a3")) {
            await queryRunner.query(`DROP TABLE IF EXISTS "instance_bans_copy"`);
            await queryRunner.query(`CREATE TABLE "instance_bans_copy" AS SELECT "id", "created_at", "reason", "user_id", "fingerprint", "ip_address", "is_allowlisted", "is_from_other_instance_ban", "origin_instance_ban_id" FROM "instance_bans"`);
            await queryRunner.query(`DROP TABLE "instance_bans"`);
            await queryRunner.query(`CREATE TABLE "instance_bans" ("id" int8 PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "reason" varchar NOT NULL, "user_id" int8, "fingerprint" varchar, "ip_address" varchar, "is_allowlisted" boolean NOT NULL DEFAULT (0), "is_from_other_instance_ban" boolean NOT NULL DEFAULT (0), "origin_instance_ban_id" int8, CONSTRAINT "FK_origin_instance_ban_id" FOREIGN KEY ("origin_instance_ban_id") REFERENCES "instance_bans" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`);
            await queryRunner.query(`INSERT INTO "instance_bans" ("id", "created_at", "reason", "user_id", "fingerprint", "ip_address", "is_allowlisted", "is_from_other_instance_ban", "origin_instance_ban_id") SELECT "id", "created_at", "reason", "user_id", "fingerprint", "ip_address", "is_allowlisted", "is_from_other_instance_ban", "origin_instance_ban_id" FROM "instance_bans_copy"`);
            await queryRunner.query(`DROP TABLE "instance_bans_copy"`);
            await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_instance_ban_fingerprint" ON "instance_bans" ("fingerprint")`);
            await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_instance_ban_ip_address" ON "instance_bans" ("ip_address")`);
            await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_instance_ban_user_id" ON "instance_bans" ("user_id")`);
        }
        const rows = await queryRunner.query(`SELECT "id", "ip_address", "origin_instance_ban_id", "is_from_other_instance_ban" FROM "instance_bans"`);
        const shared = new Set(rows.filter((row) => row.ip_address && (0, PublicNetwork_1.isPrivateAddress)(row.ip_address.replace(/^::ffff:(?=\d+\.)/i, ""))).map((row) => String(row.id)));
        const doomed = new Set(rows.filter((row) => shared.has(String(row.id)) && !!row.is_from_other_instance_ban).map((row) => String(row.id)));
        let grew = true;
        while (grew) {
            grew = false;
            for (const row of rows) {
                const id = String(row.id);
                if (doomed.has(id) || !row.is_from_other_instance_ban || row.origin_instance_ban_id === null)
                    continue;
                const origin = String(row.origin_instance_ban_id);
                if (!doomed.has(origin) && !shared.has(origin))
                    continue;
                doomed.add(id);
                grew = true;
            }
        }
        const ids = [...doomed].filter((id) => /^\d+$/.test(id));
        for (let i = 0; i < ids.length; i += 500)
            await queryRunner.query(`DELETE FROM "instance_bans" WHERE "id" IN (${ids.slice(i, i + 500).join(",")})`);
        await queryRunner.query(`UPDATE "instance_bans" SET "reason" = 'Shared an address or browser with a banned account' WHERE "reason" = 'Propagated from other instance ban'`);
    }
    async down() { }
}
exports.SharedAddressBans1792931468207 = SharedAddressBans1792931468207;
//# sourceMappingURL=1792931468207-SharedAddressBans.js.map