"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StrayMemberRoles1793062718391 = void 0;
class StrayMemberRoles1793062718391 {
    name = "StrayMemberRoles1793062718391";
    async up(queryRunner) {
        await queryRunner.query(`DELETE FROM "member_roles" WHERE EXISTS (SELECT 1 FROM "members" m JOIN "roles" r ON r."id" = "member_roles"."role_id" WHERE m."index" = "member_roles"."index" AND r."guild_id" <> m."guild_id")`);
        await queryRunner.query(`DELETE FROM "member_roles" WHERE EXISTS (SELECT 1 FROM "members" m JOIN "roles" r ON r."id" = "member_roles"."role_id" JOIN "users" u ON u."id" = m."id" WHERE m."index" = "member_roles"."index" AND r."managed" = true AND u."bot" = false)`);
    }
    async down() { }
}
exports.StrayMemberRoles1793062718391 = StrayMemberRoles1793062718391;
//# sourceMappingURL=1793062718391-StrayMemberRoles.js.map