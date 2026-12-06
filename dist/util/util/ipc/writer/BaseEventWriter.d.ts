import { Event } from "@spacebar/util";
export declare abstract class BaseEventWriter {
    abstract init(): Promise<void>;
    abstract close(): Promise<void>;
    abstract emit(event: Event): Promise<void>;
}
//# sourceMappingURL=BaseEventWriter.d.ts.map