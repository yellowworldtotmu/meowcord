"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DropDefaultIPDataKey1765665440000 = void 0;
class DropDefaultIPDataKey1765665440000 {
    name = "DropDefaultIPDataKey1765665440000";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "config" SET "value" = NULL WHERE "key" = 'security_ipdataApiKey' AND octet_length("value") = $1 AND encode(sha256(convert_to("value", 'UTF8')), 'hex') = $2`, [58, "74ac9a79970ce47f44f7c502a83b98c9e4531b1d5daf14758780e97374421193"]);
    }
    async down(_queryRunner) { }
}
exports.DropDefaultIPDataKey1765665440000 = DropDefaultIPDataKey1765665440000;
//# sourceMappingURL=1765665440000-DropDefaultIPDataKey.js.map