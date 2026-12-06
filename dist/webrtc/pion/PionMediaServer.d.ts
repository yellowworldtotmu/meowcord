import type { ClientEmitter, Codec, SignalingDelegate, SSRCs, VideoStream, WebRtcClient } from "@spacebarchat/spacebar-webrtc-types";
import { IpcClient } from "./IpcClient";
import type { VoiceModeration } from "../util/WebRtcWebSocket";
type RoomType = "guild-voice" | "dm-voice" | "stream";
declare class PionClient implements WebRtcClient<unknown> {
    readonly user_id: string;
    readonly voiceRoomId: string;
    websocket: unknown;
    readonly server: PionMediaServer;
    readonly uniqueId: `${string}-${string}-${string}-${string}-${string}`;
    readonly emitter: ClientEmitter;
    webrtcConnected: boolean;
    videoStream?: VideoStream;
    stopped: boolean;
    private incoming;
    private published;
    readonly outgoing: Map<string, SSRCs>;
    constructor(user_id: string, voiceRoomId: string, websocket: unknown, server: PionMediaServer);
    initIncomingSSRCs(ssrcs: SSRCs): void;
    getIncomingStreamSSRCs(): SSRCs;
    getOutgoingStreamSSRCsForUser(userId: string): SSRCs;
    isProducingAudio(): boolean;
    isProducingVideo(): boolean;
    publishTrack(type: "audio" | "video", ssrcs: SSRCs): Promise<void>;
    stopPublishingTrack(type: "audio" | "video"): void;
    moderate({ mute, deaf, video }: VoiceModeration): void;
    requestKeyframe(): void;
    subscribeToTrack(userId: string, type: "audio" | "video"): Promise<void>;
    unSubscribeFromTrack(userId: string, type: "audio" | "video"): void;
    isSubscribedToTrack(userId: string, type: "audio" | "video"): boolean;
}
export declare class PionMediaServer implements SignalingDelegate {
    private rooms;
    private process?;
    private stopping;
    private _ip;
    private _port;
    private restarts;
    private lastExit;
    ipc: IpcClient;
    get ip(): string;
    get port(): number;
    start(publicIp: string, portMin: number): Promise<void>;
    private spawn;
    private dropClients;
    private onIpcClose;
    private onEvent;
    health(): Promise<{
        sfu: {
            connected: boolean;
            socket: string;
            managed: boolean;
            pid: number | null;
            restarts: number;
            last_exit_code: number | null;
            last_exit_at: string | null;
            ping_ms: number | null;
            ping_error: string | null;
            public_ip: string;
            udp_port: number;
        };
        rooms: number;
        clients: number;
        connected_clients: number;
    }>;
    findClient(roomId: string, userId: string): PionClient | undefined;
    join<T>(roomId: string, userId: string, ws: T, type: RoomType): Promise<WebRtcClient<T>>;
    onOffer<T>(webRtcClient: WebRtcClient<T>, sdp: string, codecs: Codec[]): Promise<{
        sdp: string;
        selectedVideoCodec: string;
    }>;
    onClientClose: <T>(webRtcClient: WebRtcClient<T>) => void;
    updateSDP(): void;
    getClientsForRtcServer<T>(roomId: string): Set<WebRtcClient<T>>;
    stop(): Promise<void>;
}
export {};
//# sourceMappingURL=PionMediaServer.d.ts.map