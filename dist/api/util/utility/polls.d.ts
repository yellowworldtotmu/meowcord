import { Message } from "@spacebar/database";
import { MessageOptions } from "@spacebar/util/dtos/MessageOptions";
export declare function generatePollResultsMessage(message: Message): MessageOptions;
export declare function finalizePoll(messageId: string): Promise<Message | null>;
export declare function scheduleSavedPoll(message: Pick<Message, "id" | "poll">): void;
export declare function addPendingPoll(message: Pick<Message, "id">, timeoutTime: number): Promise<void>;
export declare function recoverPendingPolls(): Promise<void>;
export declare function finalizeExpiredPolls(until?: number): Promise<number>;
//# sourceMappingURL=polls.d.ts.map