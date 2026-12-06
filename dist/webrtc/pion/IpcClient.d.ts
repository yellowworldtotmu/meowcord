export interface IpcPayload {
    type: string;
    clientId: string;
    sdp?: string;
    trackType?: "audio" | "video";
    publisherId?: string;
    ssrc?: number;
    blockAudio?: boolean;
    blockVideo?: boolean;
    deaf?: boolean;
    remote?: string;
}
interface IpcMessage {
    id: string;
    type: "request" | "response" | "ping" | "pong";
    payload: IpcPayload;
    error?: string;
}
export declare class IpcClient {
    readonly socketPath: string;
    private readonly onEvent;
    private readonly onClose?;
    private socket?;
    private buffer;
    private pending;
    constructor(socketPath: string, onEvent: (payload: IpcPayload) => void, onClose?: (() => void) | undefined);
    get connected(): boolean;
    connect(timeoutMs?: number): Promise<void>;
    private tryConnect;
    private onData;
    private onMessage;
    ping(timeoutMs?: number): Promise<number>;
    request(payload: IpcPayload, timeoutMs?: number, type?: IpcMessage["type"]): Promise<IpcPayload>;
    send(payload: IpcPayload): void;
    private write;
    private rejectAll;
    close(): void;
}
export {};
//# sourceMappingURL=IpcClient.d.ts.map