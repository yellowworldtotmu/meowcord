"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollectiblePurchases1790950000000 = void 0;
class CollectiblePurchases1790950000000 {
    name = "CollectiblePurchases1790950000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "collectible_purchases" ("user_id" bigint NOT NULL, "sku_id" bigint NOT NULL, "purchased_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_collectible_purchases" PRIMARY KEY ("user_id", "sku_id"))`);
        await queryRunner.query(`ALTER TABLE "collectible_purchases" ADD CONSTRAINT "FK_collectible_purchase_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "collectible_purchases" DROP CONSTRAINT "FK_collectible_purchase_user_id"`);
        await queryRunner.query(`DROP TABLE "collectible_purchases"`);
    }
}
exports.CollectiblePurchases1790950000000 = CollectiblePurchases1790950000000;
//# sourceMappingURL=1790950000000-CollectiblePurchases.js.map