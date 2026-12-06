import { Intents } from "@spacebar/util";
import type { Payload } from "./Constants";
import type { WebSocket } from "./WebSocket";
export declare function botIntentsAllowed(intents: Intents, flags: number, guildCount: number): boolean;
export declare function filterBotDispatch(socket: Pick<WebSocket, "isBot" | "intents" | "user_id">, payload: Payload, guildId?: string): Payload | undefined;
//# sourceMappingURL=GatewayIntents.d.ts.map