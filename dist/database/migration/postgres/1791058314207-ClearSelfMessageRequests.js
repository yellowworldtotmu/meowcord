"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClearSelfMessageRequests1791058314207 = void 0;
class ClearSelfMessageRequests1791058314207 {
    name = "ClearSelfMessageRequests1791058314207";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "recipients" r SET "message_request_timestamp" = NULL WHERE r."message_request_timestamp" IS NOT NULL AND EXISTS (SELECT 1 FROM "messages" m WHERE m."channel_id" = r."channel_id" AND m."author_id" = r."user_id")`);
    }
    async down() { }
}
exports.ClearSelfMessageRequests1791058314207 = ClearSelfMessageRequests1791058314207;
//# sourceMappingURL=1791058314207-ClearSelfMessageRequests.js.map