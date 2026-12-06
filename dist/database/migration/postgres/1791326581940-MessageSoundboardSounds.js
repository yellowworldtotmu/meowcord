"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageSoundboardSounds1791326581940 = void 0;
class MessageSoundboardSounds1791326581940 {
    name = "MessageSoundboardSounds1791326581940";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "soundboard_sounds" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN IF EXISTS "soundboard_sounds"`);
    }
}
exports.MessageSoundboardSounds1791326581940 = MessageSoundboardSounds1791326581940;
//# sourceMappingURL=1791326581940-MessageSoundboardSounds.js.map