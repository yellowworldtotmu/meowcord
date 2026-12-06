"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailJetEmailClient = void 0;
const IEmailClient_1 = require("./IEmailClient");
const util_1 = require("@spacebar/util");
class MailJetEmailClient extends IEmailClient_1.BaseEmailClient {
    mailJet;
    // mailJet?: import("node-mailjet").default; // for development - doesn't work if package isn't installed
    async init() {
        // get configuration
        const { apiKey, apiSecret } = util_1.Config.get().email.mailjet;
        // ensure all required configuration values are set
        if (!apiKey || !apiSecret)
            return console.error("[Email] Mailjet has not been configured correctly.");
        try {
            // try to import the transporter package
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            this.mailJet = new (await import("node-mailjet")).default({
                apiKey: apiKey,
                apiSecret: apiSecret,
            });
        }
        catch {
            // if the package is not installed, log an error and return void so we don't set the transporter
            console.error("[Email] MailJet transport is not installed. Please run `bun add --no-save node-mailjet` to install it.");
            return;
        }
    }
    async sendMail(email) {
        if (!this.mailJet)
            throw new Error("mailJet not initialized");
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        await this.mailJet.post("send", { version: "v3.1" }).request({
            Messages: [
                {
                    From: {
                        Email: util_1.Config.get().email.senderAddress,
                        Name: util_1.Config.get().general.instanceName,
                    },
                    To: [
                        {
                            Email: email.to,
                        },
                    ],
                    Subject: email.subject,
                    TextPart: email.text,
                    HTMLPart: email.html,
                },
            ],
        });
    }
}
exports.MailJetEmailClient = MailJetEmailClient;
//# sourceMappingURL=MailJetEmailClient.js.map