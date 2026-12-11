import type { MigrationInterface, QueryRunner } from "typeorm";

export class Quests1794000000000 implements MigrationInterface {
    name = "Quests1794000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "quests" (
            "id" bigint NOT NULL,
            "name" character varying NOT NULL,
            "description" text NOT NULL,
            "task_type" character varying NOT NULL,
            "target" integer NOT NULL,
            "reward_badge_id" character varying,
            "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "ends_at" TIMESTAMP WITH TIME ZONE,
            "enabled" boolean NOT NULL DEFAULT true,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_quests_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_quests_reward_badge_id" FOREIGN KEY ("reward_badge_id") REFERENCES "badges"("id") ON DELETE SET NULL
        )`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "quest_progress" (
            "quest_id" bigint NOT NULL,
            "user_id" bigint NOT NULL,
            "progress" integer NOT NULL DEFAULT 0,
            "enrolled_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "completed_at" TIMESTAMP WITH TIME ZONE,
            "claimed_at" TIMESTAMP WITH TIME ZONE,
            "voice_synced_at" TIMESTAMP WITH TIME ZONE,
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_quest_progress" PRIMARY KEY ("quest_id", "user_id"),
            CONSTRAINT "FK_quest_progress_quest_id" FOREIGN KEY ("quest_id") REFERENCES "quests"("id") ON DELETE CASCADE,
            CONSTRAINT "FK_quest_progress_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
        )`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_quest_progress_user_id" ON "quest_progress" ("user_id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "quest_progress"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "quests"`);
    }
}
