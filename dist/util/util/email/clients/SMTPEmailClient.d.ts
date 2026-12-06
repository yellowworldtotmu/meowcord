import { BaseEmailClient, IEmail } from "./IEmailClient";
export declare class SMTPEmailClient extends BaseEmailClient {
    nodemailer?: unknown;
    transporter: unknown;
    init(): Promise<void>;
    sendMail(email: IEmail): Promise<void>;
}
//# sourceMappingURL=SMTPEmailClient.d.ts.map