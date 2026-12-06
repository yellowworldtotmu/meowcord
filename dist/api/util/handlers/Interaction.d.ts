import { Message } from "@spacebar/database";
import { BaseMessageComponents, InteractionCallbacksSchema, InteractionCallbackType, InteractionFailureReason, InteractionMessage, InteractionType } from "@spacebar/schemas";
import { PendingInteraction, Snowflake } from "@spacebar/util";
export declare function interactionTarget(interaction: Pick<PendingInteraction, "sessionId" | "userId">): {
    session_id: string;
    user_id?: undefined;
} | {
    session_id?: undefined;
    user_id: string;
};
export declare function emitInteractionSuccess(interaction: PendingInteraction): Promise<void>;
export declare function emitInteractionFailure(interaction: Pick<PendingInteraction, "id" | "nonce" | "sessionId" | "userId">, reason?: InteractionFailureReason): Promise<void>;
export declare function fetchInteractionMessage(id: string | undefined): Promise<Message | null>;
export declare function canReadInteractionMessage(message: Message, channelId: string, userId: string): boolean;
export declare function buildResolved(options: {
    type: number;
    value?: unknown;
    options?: unknown[];
}[] | undefined, guildId: string | undefined, channelId: string, extra?: {
    users?: string[];
    messages?: string[];
}, requesterId?: string): Promise<Record<string, Record<string, unknown>> | undefined>;
export declare function createInteractionMessage(interaction: PendingInteraction, data?: InteractionMessage, opts?: {
    loading?: boolean;
    followup?: boolean;
}): Promise<Message>;
export declare function editInteractionMessage(interaction: PendingInteraction, message: Message, data: Omit<InteractionMessage, "content" | "embeds" | "components"> & {
    content?: string | null;
    embeds?: InteractionMessage["embeds"] | null;
    components?: BaseMessageComponents[] | null;
}): Promise<Message>;
export declare function deleteInteractionMessage(interaction: PendingInteraction, message: Message): Promise<void>;
export declare function messageBelongsToInteraction(interaction: PendingInteraction, message: Message | null): message is Message;
export declare function processInteractionCallback(interaction: PendingInteraction, body: InteractionCallbacksSchema, files?: Express.Multer.File[]): Promise<{
    interaction: {
        id: Snowflake;
        type: InteractionType;
        response_message_id: string | undefined;
        response_message_loading: boolean;
        response_message_ephemeral: boolean;
    };
    resource: {
        type: InteractionCallbackType;
        message: import("@spacebar/schemas").PublicMessage | undefined;
    };
}>;
//# sourceMappingURL=Interaction.d.ts.map