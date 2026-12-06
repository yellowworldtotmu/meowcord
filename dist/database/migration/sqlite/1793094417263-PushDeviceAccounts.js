"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushDeviceAccounts1793094417263 = void 0;
class PushDeviceAccounts1793094417263 {
    name = "PushDeviceAccounts1793094417263";
    async up(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "UQ_push_devices_provider_token"`);
        await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "UQ_push_devices_provider_token_user" ON "push_devices" ("provider", "token", "user_id")`);
    }
    async down() { }
}
exports.PushDeviceAccounts1793094417263 = PushDeviceAccounts1793094417263;
//# sourceMappingURL=1793094417263-PushDeviceAccounts.js.map