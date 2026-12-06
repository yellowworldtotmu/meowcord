"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailConfiguration = void 0;
const email_1 = require("./subconfigurations/email");
const SendGrid_1 = require("./subconfigurations/email/SendGrid");
class EmailConfiguration {
    provider = null;
    senderAddress = null;
    smtp = new email_1.SMTPConfiguration();
    mailgun = new email_1.MailGunConfiguration();
    mailjet = new email_1.MailJetConfiguration();
    sendgrid = new SendGrid_1.SendGridConfiguration();
}
exports.EmailConfiguration = EmailConfiguration;
//# sourceMappingURL=EmailConfiguration.js.map