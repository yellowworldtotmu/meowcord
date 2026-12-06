import { EventOpts } from "@spacebar/util";
import { WebSocket } from "@spacebar/gateway";
export declare function subscribedChannels(socket: WebSocket): Set<string>;
export declare function handlePresenceUpdate(this: WebSocket, opts: EventOpts): Promise<unknown> | undefined;
export declare function setupListener(this: WebSocket): Promise<void>;
export declare function consume(this: WebSocket, opts: EventOpts): Promise<void>;
//# sourceMappingURL=listener.d.ts.map