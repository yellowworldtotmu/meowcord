import { BaseEmailClient, IEmail } from "./IEmailClient";
export declare class MailGunEmailClient extends BaseEmailClient {
    mailGun?: unknown;
    mailGunClient?: unknown;
    init(): Promise<void>;
    sendMail(email: IEmail): Promise<void>;
}
//# sourceMappingURL=MailGunEmailClient.d.ts.map