"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscoveryCategoryIcon1723577874393 = void 0;
class DiscoveryCategoryIcon1723577874393 {
    name = "DiscoveryCategoryIcon1723577874393";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE categories ADD icon text NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE categories DROP COLUMN icon");
    }
}
exports.DiscoveryCategoryIcon1723577874393 = DiscoveryCategoryIcon1723577874393;
//# sourceMappingURL=1723577874393-discoveryCategoryIcon.js.map