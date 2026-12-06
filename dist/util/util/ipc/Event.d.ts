import EventEmitter from "node:events";
import { Channel } from "amqplib";
import { Event } from "../../interfaces";
import { BaseEventWriter } from "./writer/BaseEventWriter";
export declare const events: EventEmitter<any>;
type EmitHook = (payload: Omit<Event, "created_at">) => unknown;
export declare const GuildCacheEventId = "sb-guild-cache";
export declare function emitEvent(payload: Omit<Event, "created_at">): Promise<void>;
export declare function useEventWriter(eventWriter: BaseEventWriter): void;
export declare function onEmitEvent(hook: EmitHook): void;
export declare function initEvent(): Promise<void>;
export interface EventOpts extends Event {
    acknowledge?: () => unknown;
    channel?: Channel;
    cancel: (id?: string) => unknown;
}
export interface ListenEventOpts {
    channel?: Channel;
    acknowledge?: boolean;
}
export interface ProcessEvent {
    type: "event";
    event: Event;
    id: string;
}
export declare function listenEvent(event: string, callback: (event: EventOpts) => unknown, opts?: ListenEventOpts): Promise<() => Promise<void>>;
export {};
//# sourceMappingURL=Event.d.ts.map