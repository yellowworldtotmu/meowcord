import { EmbeddedActivityInstance, EmbeddedActivityLocation } from "../../util/interfaces/Event";
import { ActivityInstance, ActivityInstanceParticipant } from "../entities/EmbeddedActivity";
type Listener = (instance: ActivityInstance, participants: ActivityInstanceParticipant[]) => void;
export declare class ActivityInstances {
    private static listeners;
    static onChange(listener: Listener): () => boolean;
    static location(channelId: string, guildId?: string | null): EmbeddedActivityLocation;
    static compositeId(instance: Pick<ActivityInstance, "id" | "channel_id" | "guild_id">): string;
    static participants(instanceId: string): Promise<ActivityInstanceParticipant[]>;
    static find(applicationId: string, instanceId: string): Promise<ActivityInstance | null>;
    static serialize(instance: ActivityInstance, participants?: ActivityInstanceParticipant[]): Promise<EmbeddedActivityInstance>;
    static publish(instance: ActivityInstance, participants?: ActivityInstanceParticipant[]): Promise<EmbeddedActivityInstance>;
    static join(opts: {
        applicationId: string;
        channelId: string;
        guildId?: string | null;
        userId: string;
        sessionId: string;
        nonce?: string | null;
    }): Promise<{
        instance: ActivityInstance;
        data: EmbeddedActivityInstance;
    }>;
    static leave(instance: ActivityInstance, userId: string, sessionId?: string): Promise<boolean>;
    static userLeftChannel(channelId: string, userId: string): Promise<void>;
    static forGuilds(guildIds: string[]): Promise<Map<string, EmbeddedActivityInstance[]>>;
    static sweep(): Promise<void>;
}
export {};
//# sourceMappingURL=ActivityInstances.d.ts.map