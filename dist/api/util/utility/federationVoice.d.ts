import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
type Raw = Record<string, unknown>;
export declare const federatedVoiceEndpoint: () => string | null;
export type CallScope = {
    guild_id: string;
    dm?: undefined;
} | {
    guild_id?: undefined;
    dm: string;
};
export declare const scopeOf: (guild_id: string | null | undefined, channel_id: string | null | undefined) => CallScope | null;
export declare function applyRemoteVoiceState(data: Raw, scope: CallScope, emit?: boolean): Promise<void>;
export declare function applyVoiceServerUpdate(data: Raw, scope: CallScope, recipients: string[]): Promise<void>;
export declare function hostVoiceState(sender: string, body: Raw): Promise<{
    voice_state: Record<string, unknown> | null;
}>;
export type StreamParts = {
    type: "guild" | "call";
    guild_id: string | null;
    channel_id: string;
    user_id: string;
};
export declare const parseStreamKey: (key: unknown) => StreamParts | null;
export declare const streamKey: (parts: StreamParts) => string;
export declare function hostVoiceStream(sender: string, body: Raw): Promise<{}>;
export declare function applyRemoteStream(sender: string, event: string, data: Raw, recipients: string[]): Promise<void>;
export declare function applyRemoteCall(sender: string, event: string, data: Raw, recipients: string[]): Promise<void>;
export interface VoiceUpgradeTarget {
    handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer, federation: {
        sender: string;
        incoming(data: unknown): Promise<unknown>;
        outgoing(data: unknown): Promise<unknown>;
    }): void;
}
export declare function hostVoiceUpgrade(target: VoiceUpgradeTarget): (request: IncomingMessage, socket: Duplex, head: Buffer) => void;
export declare function homeVoiceUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer): void;
export declare function startFederatedVoice(): void;
export {};
//# sourceMappingURL=federationVoice.d.ts.map