import { Event } from "@spacebar/util";
import { BaseEventWriter } from "./BaseEventWriter";
export declare class RabbitMqSingleWriter extends BaseEventWriter {
    private static readonly maxQueuedEvents;
    private static readonly maxQueuedBytes;
    private readonly transport;
    private readonly publishing;
    private publication;
    private queuedBytes;
    private closing?;
    constructor(host: string);
    init(): Promise<void>;
    close(): Promise<void>;
    private closeOnce;
    emit(event: Event): Promise<void>;
    private full;
    private publish;
    private waitForDrain;
}
//# sourceMappingURL=RabbitMqSingleWriter.d.ts.map