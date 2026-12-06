import { Channel, ChannelModel } from "amqplib";
export declare class RabbitMqConnection {
    private readonly host;
    private readonly label;
    private readonly setup;
    private readonly finalize;
    private readonly drain;
    private connection?;
    private channel?;
    private connecting?;
    private closing?;
    private controller?;
    private timer?;
    private releaseDelay?;
    private stopping;
    private registered;
    constructor(host: string, label: string, setup: (connection: ChannelModel) => Promise<Channel>, finalize: () => Promise<void>, drain?: () => Promise<unknown>);
    init(delay?: boolean): Promise<void>;
    getChannel(): Channel;
    private cancel;
    close(): Promise<void>;
    private closeOnce;
    private wait;
    private connectUntilReady;
    private attach;
}
//# sourceMappingURL=RabbitMqConnection.d.ts.map