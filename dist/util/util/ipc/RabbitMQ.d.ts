import { Channel, ChannelModel } from "amqplib";
import { Event } from "../../interfaces";
import type { EventOpts } from "./Event";
export declare class RabbitMQ {
    static connection: ChannelModel | null;
    static channel: Channel | null;
    private static events;
    private static isReconnecting;
    private static stopping;
    private static lifecycleRegistered;
    private static connecting?;
    private static connectionController?;
    private static reconnectTimer?;
    private static releaseReconnect?;
    private static readonly maxQueuedEvents;
    private static readonly maxQueuedBytes;
    private static readonly publishing;
    private static publication;
    private static queuedBytes;
    private static closing?;
    private static readonly BASE_RECONNECT_DELAY_MS;
    static on(event: "reconnected" | "disconnected", listener: () => void): void;
    static off(event: "reconnected" | "disconnected", listener: () => void): void;
    static init(): Promise<void>;
    private static installLifecycleListeners;
    private static connect;
    private static connectUntilReady;
    private static waitForReconnect;
    private static attachConnectionListeners;
    private static cancelReconnect;
    static stopReconnecting(): Promise<void>;
    static close(): Promise<void>;
    private static closeOnce;
    static getSafeChannel(): Promise<Channel>;
    /**
     * Check if RabbitMQ is currently connected and ready.
     */
    static isConnected(): boolean;
    static publishEvent(id: string, payload: Omit<Event, "created_at">): Promise<void>;
    private static full;
    private static publish;
    private static waitForDrain;
}
export declare function rabbitListen(channel: Channel, id: string, callback: (event: EventOpts) => unknown, opts?: {
    acknowledge?: boolean;
}): Promise<() => Promise<void>>;
//# sourceMappingURL=RabbitMQ.d.ts.map