import { BaseEmailClient, IEmail } from "./IEmailClient";
export declare class SendGridEmailClient extends BaseEmailClient {
    sendGrid?: unknown;
    init(): Promise<void>;
    sendMail(email: IEmail): Promise<void>;
}
//# sourceMappingURL=SendGridEmailClient.d.ts.map