"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NewUserSettings1719776735000 = void 0;
class NewUserSettings1719776735000 {
    name = "NewUserSettings1719776735000";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE user_settings ADD COLUMN friend_discovery_flags integer DEFAULT 0;");
        await queryRunner.query("ALTER TABLE user_settings ADD COLUMN view_nsfw_guilds boolean DEFAULT true;");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE user_settings DROP COLUMN friend_discovery_flags;");
        await queryRunner.query("ALTER TABLE user_settings DROP COLUMN view_nsfw_guilds;");
    }
}
exports.NewUserSettings1719776735000 = NewUserSettings1719776735000;
//# sourceMappingURL=1719776735000-newUserSettings.js.map