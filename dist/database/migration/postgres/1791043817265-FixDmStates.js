"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FixDmStates1791043817265 = void 0;
class FixDmStates1791043817265 {
    name = "FixDmStates1791043817265";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "messages" SET "type" = 0, "message_reference" = NULL, "message_reference_id" = NULL WHERE "type" = 19 AND "message_reference" IS NOT NULL AND ("message_reference"->>'message_id') IS NULL`);
        await queryRunner.query(`UPDATE "recipients" r SET "message_request_timestamp" = NULL WHERE r."message_request_timestamp" IS NOT NULL AND EXISTS (SELECT 1 FROM "messages" m WHERE m."channel_id" = r."channel_id" AND m."author_id" = r."user_id")`);
    }
    async down() { }
}
exports.FixDmStates1791043817265 = FixDmStates1791043817265;
//# sourceMappingURL=1791043817265-FixDmStates.js.map