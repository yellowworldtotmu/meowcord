import { ApplicationCommandType, InteractionType } from "@spacebar/schemas";
import { Snowflake } from "@spacebar/util";
export interface PendingInteraction {
    id: Snowflake;
    token: string;
    applicationId: string;
    userId: string;
    sessionId?: string;
    channelId: string;
    guildId?: string;
    nonce?: string;
    messageId?: string;
    messageEphemeral?: boolean;
    type: InteractionType;
    commandType?: ApplicationCommandType;
    commandName?: string;
    commandId?: string;
    commandOptions?: unknown[];
    targetId?: string;
    customId?: string;
    componentType?: number;
    authorizingOwners: Record<string, string>;
    forceEphemeral?: boolean;
    triggeringInteraction?: Omit<PendingInteraction, "triggeringInteraction">;
    acknowledged: boolean;
    failureSent?: boolean;
    responseMessageId?: string;
    responseEphemeral?: boolean;
    responseLoading?: boolean;
    modalComponents?: unknown[];
}
export declare const INTERACTION_TOKEN_LIFETIME: number;
export declare function storeInteraction(interaction: Omit<PendingInteraction, "acknowledged">): Promise<PendingInteraction>;
export declare function findInteraction(id: Snowflake | string): Promise<PendingInteraction | undefined>;
export declare function getInteractionByToken(applicationId: string, token: string): Promise<PendingInteraction | undefined>;
export declare function acknowledgeInteraction(interaction: PendingInteraction): Promise<boolean>;
export declare function releaseInteraction(interaction: PendingInteraction): Promise<void>;
export declare function saveInteraction(interaction: PendingInteraction): Promise<void>;
//# sourceMappingURL=Interactions.d.ts.map