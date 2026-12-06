import { BaseEmailClient, IEmail } from "./IEmailClient";
export declare class MailJetEmailClient extends BaseEmailClient {
    mailJet?: unknown;
    init(): Promise<void>;
    sendMail(email: IEmail): Promise<void>;
}
//# sourceMappingURL=MailJetEmailClient.d.ts.map