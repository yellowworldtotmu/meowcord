"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationInteractionKeys1790950000000 = void 0;
class ApplicationInteractionKeys1790950000000 {
    name = "ApplicationInteractionKeys1790950000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "applications" ADD "interactions_private_key" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "interactions_private_key"`);
    }
}
exports.ApplicationInteractionKeys1790950000000 = ApplicationInteractionKeys1790950000000;
//# sourceMappingURL=1790950000000-ApplicationInteractionKeys.js.map