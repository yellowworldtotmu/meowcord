"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamMemberRole1724477620293 = void 0;
class TeamMemberRole1724477620293 {
    name = "TeamMemberRole1724477620293";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE team_members ADD COLUMN role text NOT NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE team_members DROP COLUMN role");
    }
}
exports.TeamMemberRole1724477620293 = TeamMemberRole1724477620293;
//# sourceMappingURL=1724477620293-teamMemberRole.js.map