import { WebSocket } from "./WebSocket";
export declare function parseStreamKey(streamKey: string): {
    type: "guild" | "call";
    channelId: string;
    guildId?: string;
    userId: string;
};
export declare function generateStreamKey(type: "guild" | "call", guildId: string | undefined, channelId: string, userId: string): string;
export declare function clearCallStateOnStartup(): Promise<void>;
export declare function cleanupOnStartup(): Promise<void>;
export declare function expirePresences(all?: boolean): Promise<number>;
export declare function startPresenceSweep(): void;
export declare function stopPresenceSweep(): Promise<void>;
export declare function handleOffloadedGatewayRequest(socket: WebSocket, url: string, body: unknown): Promise<boolean>;
//# sourceMappingURL=Utils.d.ts.map