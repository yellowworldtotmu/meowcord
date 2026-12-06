"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomGames1791550000000 = void 0;
class CustomGames1791550000000 {
    name = "CustomGames1791550000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "custom_games" ("id" bigint NOT NULL, "name" character varying NOT NULL, "aliases" jsonb NOT NULL DEFAULT '[]', "icon_hash" character varying, "cover_image_hash" character varying, "created_by" bigint, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_custom_games" PRIMARY KEY ("id"))`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "custom_games"`);
    }
}
exports.CustomGames1791550000000 = CustomGames1791550000000;
//# sourceMappingURL=1791550000000-CustomGames.js.map