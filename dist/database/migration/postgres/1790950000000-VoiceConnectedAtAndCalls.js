"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceConnectedAtAndCalls1790950000000 = void 0;
class VoiceConnectedAtAndCalls1790950000000 {
    name = "VoiceConnectedAtAndCalls1790950000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "voice_states" ADD "connected_at" bigint`);
        await queryRunner.query(`ALTER TABLE "messages" ADD "call" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "call"`);
        await queryRunner.query(`ALTER TABLE "voice_states" DROP COLUMN "connected_at"`);
    }
}
exports.VoiceConnectedAtAndCalls1790950000000 = VoiceConnectedAtAndCalls1790950000000;
//# sourceMappingURL=1790950000000-VoiceConnectedAtAndCalls.js.map