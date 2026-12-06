export interface VoiceStateRequest {
    guild_id?: string | null;
    channel_id?: string | null;
    self_mute: boolean;
    self_deaf: boolean;
    self_video?: boolean;
}
export type VoiceStateApplier = (user_id: string, session_id: string, body: VoiceStateRequest) => Promise<Record<string, unknown> | null>;
export type VoiceStateRelay = (user_id: string, session_id: string, body: VoiceStateRequest) => Promise<boolean>;
export type StreamOperation = "create" | "watch" | "delete" | "paused";
export type StreamApplier = (user_id: string, session_id: string, operation: StreamOperation, body: Record<string, unknown>) => Promise<void>;
export type StreamRelay = (user_id: string, session_id: string, operation: StreamOperation, body: Record<string, unknown>) => Promise<boolean>;
export type RemoteCallLookup = (channel_id: string) => Record<string, unknown> | null;
export declare const FederatedVoice: {
    connected: Set<string>;
    setApplier(apply: VoiceStateApplier): void;
    setRelay(relay: VoiceStateRelay | undefined): void;
    readonly canApply: boolean;
    apply(user_id: string, session_id: string, body: VoiceStateRequest): Promise<Record<string, unknown> | null>;
    relay(user_id: string, session_id: string, body: VoiceStateRequest): Promise<boolean>;
    setStreamApplier(apply: StreamApplier): void;
    setStreamRelay(relay: StreamRelay | undefined): void;
    applyStream(user_id: string, session_id: string, operation: StreamOperation, body: Record<string, unknown>): Promise<void>;
    relayStream(user_id: string, session_id: string, operation: StreamOperation, body: Record<string, unknown>): Promise<boolean>;
    setRemoteCalls(lookup: RemoteCallLookup | undefined): void;
    remoteCall(channel_id: string): Record<string, unknown> | null;
};
export declare const FEDERATED_VOICE_PATH = "/federated-voice";
export declare const HOST_VOICE_PATH = "/federation/v2/voice";
export declare const hostVoiceSession: (sessionId: string) => string;
export declare const turnSecret: () => string;
export declare const isRelayablePeer: (peer: string, allowPrivate?: boolean) => boolean;
export declare const turnSettings: (env?: NodeJS.ProcessEnv) => {
    enabled: boolean;
    port: number;
    host: string;
    allowPrivatePeers: boolean;
    ttl: number;
};
export interface TurnCredentials {
    urls: string[];
    username: string;
    credential: string;
    expires_at: number;
}
export declare function turnCredentials(peer: string, options?: {
    secret?: string;
    now?: number;
    env?: NodeJS.ProcessEnv;
}): TurnCredentials | null;
//# sourceMappingURL=Voice.d.ts.map