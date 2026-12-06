export interface IEmail {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
}
export interface IEmailClient {
    init: () => Promise<void>;
    sendMail: (email: IEmail) => Promise<void>;
}
export declare class BaseEmailClient implements IEmailClient {
    init(): Promise<void>;
    sendMail(email: IEmail): Promise<void>;
}
//# sourceMappingURL=IEmailClient.d.ts.map