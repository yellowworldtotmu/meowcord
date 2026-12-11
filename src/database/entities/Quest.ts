import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Badge } from "./Badge";
import { BaseClass, BaseClassWithoutId } from "./BaseClass";
import { User } from "./User";

export type QuestTaskType = "MESSAGE" | "REACTION" | "VOICE_MINUTE";

@Entity({
    name: "quests",
})
export class Quest extends BaseClass {
    @Column()
    name: string;

    @Column({ type: "text" })
    description: string;

    @Column({ type: "varchar" })
    task_type: QuestTaskType;

    @Column({ type: "int" })
    target: number;

    @Column({ type: "varchar", nullable: true })
    reward_badge_id?: string | null;

    @ManyToOne(() => Badge, { onDelete: "SET NULL", nullable: true })
    @JoinColumn({ name: "reward_badge_id", foreignKeyConstraintName: "FK_quests_reward_badge_id" })
    reward_badge?: Badge | null;

    @Column({ type: "timestamptz", default: () => "now()" })
    starts_at: Date = new Date();

    @Column({ type: "timestamptz", nullable: true })
    ends_at?: Date | null;

    @Column({ type: "boolean", default: true })
    enabled: boolean = true;

    @Column({ type: "timestamptz", default: () => "now()" })
    created_at: Date = new Date();

    @Column({ type: "timestamptz", default: () => "now()" })
    updated_at: Date = new Date();
}

@Entity({
    name: "quest_progress",
})
export class QuestProgress extends BaseClassWithoutId {
    @PrimaryColumn({ type: "int8" })
    quest_id: string;

    @JoinColumn({ name: "quest_id", foreignKeyConstraintName: "FK_quest_progress_quest_id" })
    @ManyToOne(() => Quest, { onDelete: "CASCADE" })
    quest: Quest;

    @PrimaryColumn({ type: "int8" })
    @Index("IDX_quest_progress_user_id")
    user_id: string;

    @JoinColumn({ name: "user_id", foreignKeyConstraintName: "FK_quest_progress_user_id" })
    @ManyToOne(() => User, { onDelete: "CASCADE" })
    user: User;

    @Column({ type: "int", default: 0 })
    progress: number = 0;

    @Column({ type: "timestamptz", default: () => "now()" })
    enrolled_at: Date = new Date();

    @Column({ type: "timestamptz", nullable: true })
    completed_at?: Date | null;

    @Column({ type: "timestamptz", nullable: true })
    claimed_at?: Date | null;

    @Column({ type: "timestamptz", nullable: true })
    voice_synced_at?: Date | null;

    @Column({ type: "timestamptz", default: () => "now()" })
    updated_at: Date = new Date();
}
