"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteBotUsersWithoutAnApplication1761113394664 = void 0;
class DeleteBotUsersWithoutAnApplication1761113394664 {
    name = "DeleteBotUsersWithoutAnApplication1761113394664";
    async up(queryRunner) {
        await queryRunner.query(`DELETE FROM users WHERE bot = true AND id NOT IN (SELECT bot_user_id FROM applications);`);
    }
    async down(_) { }
}
exports.DeleteBotUsersWithoutAnApplication1761113394664 = DeleteBotUsersWithoutAnApplication1761113394664;
//# sourceMappingURL=1761113394664-delete-bot-users-without-an-application.js.map