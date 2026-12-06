import { EventOpts } from "@spacebar/util";
export declare abstract class BaseEventListener {
    abstract init(): Promise<void>;
    abstract close(): Promise<void>;
    abstract listen(event: string, callback: (event: EventOpts) => unknown): Promise<() => Promise<void>>;
}
//# sourceMappingURL=BaseEventListener.d.ts.map