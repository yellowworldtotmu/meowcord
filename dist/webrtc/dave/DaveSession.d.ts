import { WebRtcWebSocket } from "../util/WebRtcWebSocket";
export declare const DAVE_PROTOCOL_VERSION = 1;
export declare class DaveSession {
    readonly roomId: string;
    readonly groupId: Buffer;
    private readonly sockets;
    private readonly keyPackages;
    private leaves;
    private epoch;
    private established;
    private proposals;
    private transitions;
    private nextTransitionId;
    private constructor();
    static get(roomId: string, channelId: string): DaveSession;
    static onTransitionExecuted(listener: (roomId: string) => void): void;
    static find(roomId?: string): DaveSession | undefined;
    static count(): number;
    private log;
    private members;
    private send;
    private sendJson;
    join(socket: WebRtcWebSocket): Promise<void>;
    rebind(userId: string, from: WebRtcWebSocket, to: WebRtcWebSocket): void;
    leave(userId: string, socket?: WebRtcWebSocket): Promise<void>;
    private reset;
    onKeyPackage(socket: WebRtcWebSocket, data: Buffer): Promise<void>;
    private update;
    onCommitWelcome(socket: WebRtcWebSocket, data: Buffer): Promise<void>;
    onReadyForTransition(userId: string, transitionId: number): Promise<void>;
    onInvalidCommitWelcome(userId: string, transitionId: number): Promise<void>;
    private flushTransitions;
    private execute;
    private encodeAppend;
    private encodeRevoke;
    private revoke;
    private broadcast;
}
//# sourceMappingURL=DaveSession.d.ts.map