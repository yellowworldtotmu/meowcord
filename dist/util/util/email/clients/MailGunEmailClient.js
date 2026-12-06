"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailGunEmailClient = void 0;
const IEmailClient_1 = require("./IEmailClient");
const util_1 = require("@spacebar/util");
// NOTE: mailgun supports SMTP, is there any point in maintaining this?
class MailGunEmailClient extends IEmailClient_1.BaseEmailClient {
    mailGun;
    mailGunClient;
    // mailGun?: import("mailgun.js").default; // for development - doesn't work if package isn't installed
    // mailGunClient?: import("mailgun.js/Classes/MailgunClient").default; // for development - doesn't work if package isn't installed
    async init() {
        // get configuration
        const { apiKey, username, domain, isEuropean } = util_1.Config.get().email.mailgun;
        // ensure all required configuration values are set
        if (!apiKey || !domain || !username)
            return console.error("[Email] Mailgun has not been configured correctly.");
        try {
            // try to import the transporter package
            this.mailGun = new (require("mailgun.js").default)(FormData);
        }
        catch {
            // if the package is not installed, log an error and return void so we don't set the transporter
            console.error("[Email] MailGun transport is not installed. Please run `bun add --optional mailgun.js` to install it.");
            return;
        }
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        this.mailGun.client({
            username: username,
            key: apiKey,
            url: isEuropean ? "https://api.eu.mailgun.net" : undefined,
        });
    }
    async sendMail(email) {
        if (!this.mailGun)
            throw new Error("MailGun not initialized");
        if (!this.mailGunClient)
            throw new Error("MailGun not initialized");
        const { domain } = util_1.Config.get().email.mailgun;
        if (!domain)
            throw new Error("MailGun domain not configured");
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        await this.mailGunClient.messages.create(domain, {
            to: email.to,
            from: email.from,
            subject: email.subject,
            text: email.text,
            html: email.html,
        });
    }
}
exports.MailGunEmailClient = MailGunEmailClient;
//# sourceMappingURL=MailGunEmailClient.js.map