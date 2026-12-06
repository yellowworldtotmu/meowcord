"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminTimeseriesIndexes1792961538274 = void 0;
class AdminTimeseriesIndexes1792961538274 {
    name = "AdminTimeseriesIndexes1792961538274";
    async up(queryRunner) {
        if (await queryRunner.hasTable("reports"))
            await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_reports_resolved_at" ON "reports" ("resolved_at")`);
        if (await queryRunner.hasTable("federated_objects"))
            await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_federated_objects_created_at" ON "federated_objects" ("created_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_federated_objects_created_at"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_reports_resolved_at"`);
    }
}
exports.AdminTimeseriesIndexes1792961538274 = AdminTimeseriesIndexes1792961538274;
//# sourceMappingURL=1792961538274-AdminTimeseriesIndexes.js.map