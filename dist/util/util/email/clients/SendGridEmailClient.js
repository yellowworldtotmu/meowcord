"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendGridEmailClient = void 0;
const IEmailClient_1 = require("./IEmailClient");
const util_1 = require("@spacebar/util");
class SendGridEmailClient extends IEmailClient_1.BaseEmailClient {
    sendGrid;
    // sendGrid?: typeof import("@sendgrid/mail"); // for development - doesn't work if package isn't installed
    async init() {
        // get configuration
        const { apiKey } = util_1.Config.get().email.sendgrid;
        // ensure all required configuration values are set
        if (!apiKey)
            return console.error("[Email] SendGrid has not been configured correctly.");
        try {
            // try to import the transporter package
            this.sendGrid = require("@sendgrid/mail").default;
        }
        catch {
            // if the package is not installed, log an error and return void so we don't set the transporter
            console.error("[Email] SendGrid transport is not installed. Please run `bun add --no-save @sendgrid/mail` to install it.");
            return;
        }
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        this.sendGrid.setApiKey(apiKey);
    }
    async sendMail(email) {
        if (!this.sendGrid)
            throw new Error("SendGrid not initialized");
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        await this.sendGrid.send({
            to: email.to,
            from: email.from,
            subject: email.subject,
            text: email.text,
            html: email.html,
        });
    }
}
exports.SendGridEmailClient = SendGridEmailClient;
//# sourceMappingURL=SendGridEmailClient.js.map