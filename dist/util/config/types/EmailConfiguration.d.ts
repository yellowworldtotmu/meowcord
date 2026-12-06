import { MailGunConfiguration, MailJetConfiguration, SMTPConfiguration } from "./subconfigurations/email";
import { SendGridConfiguration } from "./subconfigurations/email/SendGrid";
export declare class EmailConfiguration {
    provider: string | null;
    senderAddress: string | null;
    smtp: SMTPConfiguration;
    mailgun: MailGunConfiguration;
    mailjet: MailJetConfiguration;
    sendgrid: SendGridConfiguration;
}
//# sourceMappingURL=EmailConfiguration.d.ts.map