import type { WebRtcWebSocket } from "./WebRtcWebSocket";
export declare function daveIdOf(user_id: string): Promise<string | null>;
export declare const daveIds: (sockets: WebRtcWebSocket[], receiver: WebRtcWebSocket) => {
    meowcord_dave: {
        user_id: string;
        dave: string;
    }[];
} | {
    meowcord_dave?: undefined;
};
//# sourceMappingURL=DaveIdentity.d.ts.map