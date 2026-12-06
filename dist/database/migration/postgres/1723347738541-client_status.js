"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.client_status1723347738541 = void 0;
class client_status1723347738541 {
    name = "client_status1723347738541";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE sessions ADD client_status text NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE sessions DROP COLUMN client_status");
    }
}
exports.client_status1723347738541 = client_status1723347738541;
//# sourceMappingURL=1723347738541-client_status.js.map