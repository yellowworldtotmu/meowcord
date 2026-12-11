import type { MigrationInterface, QueryRunner } from "typeorm";

export class Quests1794000000000 implements MigrationInterface {
    name = "Quests1794000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "quests" (
            "id" int8 NOT NULL,
            "name" varchar NOT NULL,
            "description" text NOT NULL,
            "task_type" varchar NOT NULL,
            "target" integer NOT NULL,
            "reward_badge_id" varchar,
            "starts_at" datetime NOT NULL DEFAULT ((strftime('%Y-%m-%d %H:%M:%f', 'now'))),
            "ends_at" datetime,
            "enabled" boolean NOT NULL DEFAULT 1,
            "created_at" datetime NOT NULL DEFAULT ((strftime('%Y-%m-%d %H:%M:%f', 'now'))),
            "updated_at" datetime NOT NULL DEFAULT ((strftime('%Y-%m-%d %H:%M:%f', 'now'))),
            CONSTRAINT "PK_quests_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_quests_reward_badge_id" FOREIGN KEY ("reward_badge_id") REFERENCES "badges" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
        )`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "quest_progress" (
            "quest_id" int8 NOT NULL,
            "user_id" int8 NOT NULL,
            "progress" integer NOT NULL DEFAULT 0,
            "enrolled_at" datetime NOT NULL DEFAULT ((strftime('%Y-%m-%d %H:%M:%f', 'now'))),
            "completed_at" datetime,
            "claimed_at" datetime,
            "voice_synced_at" datetime,
            "updated_at" datetime NOT NULL DEFAULT ((strftime('%Y-%m-%d %H:%M:%f', 'now'))),
            CONSTRAINT "PK_quest_progress" PRIMARY KEY ("quest_id", "user_id"),
            CONSTRAINT "FK_quest_progress_quest_id" FOREIGN KEY ("quest_id") REFERENCES "quests" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
            CONSTRAINT "FK_quest_progress_user_id" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
        )`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_quest_progress_user_id" ON "quest_progress" ("user_id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "quest_progress"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "quests"`);
    }
}
