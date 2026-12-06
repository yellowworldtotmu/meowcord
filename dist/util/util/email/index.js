"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Email = exports.MailTypes = void 0;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const entities_1 = require("../../../database/entities");
const Config_1 = require("../Config");
const Branding_1 = require("../Branding");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const Token_1 = require("../Token");
const SendGridEmailClient_1 = require("./clients/SendGridEmailClient");
const SMTPEmailClient_1 = require("./clients/SMTPEmailClient");
const MailGunEmailClient_1 = require("./clients/MailGunEmailClient");
const MailJetEmailClient_1 = require("./clients/MailJetEmailClient");
const ASSET_FOLDER_PATH = node_path_1.default.join(__dirname, "..", "..", "..", "..", "assets");
var MailTypes;
(function (MailTypes) {
    MailTypes["verifyEmail"] = "verifyEmail";
    MailTypes["resetPassword"] = "resetPassword";
    MailTypes["changePassword"] = "changePassword";
})(MailTypes || (exports.MailTypes = MailTypes = {}));
const escapeHtml = (text) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const publicOrigin = () => {
    const { frontPage, serverName } = Config_1.Config.get().general;
    const endpoint = Config_1.Config.get().api.endpointPublic;
    return [frontPage, serverName, endpoint].map((x) => (x && /^https?:\/\//.test(x) ? new URL(x).origin : null)).find(Boolean) ?? "";
};
const WORDMARK_TEXT_STYLE = "color: white; font-family: Arial, Helvetica, sans-serif; font-size: 28px; font-weight: 800; line-height: 36px";
const instanceWordmark = () => {
    const origin = publicOrigin();
    const { icon, logo } = (0, Branding_1.emailImageUrls)();
    const name = escapeHtml((0, Branding_1.instanceName)());
    if (logo)
        return `<img src="${origin}${logo}" alt="${name}" style="width: 100%; max-width: 200px; margin: 0 auto; display: block; padding: 20px; text-align: center; ${WORDMARK_TEXT_STYLE}" />`;
    return `<div style="padding: 20px; text-align: center"><img src="${origin}${icon}" alt="" style="width: 36px; height: 36px; object-fit: contain; vertical-align: middle" /><span style="margin-left: 10px; vertical-align: middle; ${WORDMARK_TEXT_STYLE}">${name}</span></div>`;
};
exports.Email = {
    transporter: null,
    init: async function () {
        const { provider } = Config_1.Config.get().email;
        if (!provider)
            return;
        switch (provider) {
            case "smtp":
                this.transporter = new SMTPEmailClient_1.SMTPEmailClient();
                break;
            case "sendgrid":
                this.transporter = new SendGridEmailClient_1.SendGridEmailClient();
                break;
            case "mailgun":
                this.transporter = new MailGunEmailClient_1.MailGunEmailClient();
                break;
            case "mailjet":
                this.transporter = new MailJetEmailClient_1.MailJetEmailClient();
                break;
            default:
                console.error(`[Email] Invalid provider: ${provider}`);
                return;
        }
        if (!this.transporter)
            return console.error(`[Email] Invalid provider: ${provider}`);
        console.log(`[Email] Initializing ${provider} transport...`);
        await this.transporter.init();
        console.log(`[Email] ${provider} transport initialized.`);
    },
    /**
     * Replaces all placeholders in an email template with the correct values
     */
    doReplacements: function (template, user, actionUrl, ipInfo) {
        const { instanceName } = Config_1.Config.get().general;
        const replacements = [
            ["{instanceWordmark}", instanceWordmark()],
            ["{instanceName}", instanceName],
            ["{userUsername}", user.username],
            ["{userDiscriminator}", user.discriminator],
            ["{userId}", user.id],
            ["{phoneNumber}", user.phone?.slice(-4)],
            ["{userEmail}", user.email],
            ["{actionUrl}", actionUrl],
            ["{ipAddress}", ipInfo?.ip],
            ["{locationCity}", ipInfo?.city],
            ["{locationRegion}", ipInfo?.region],
            ["{locationCountryName}", ipInfo?.country_name],
        ];
        // loop through all replacements and replace them in the template
        for (const [key, value] of Object.values(replacements)) {
            if (!value)
                continue;
            template = template.replaceAll(key, value);
        }
        return template;
    },
    /**
     * Generates a password reset link
     * @param type the MailType to generate a link for
     * @param id user id
     */
    generateLink: async function (type, id) {
        const user = await entities_1.User.findOne({
            where: { id },
            select: { id: true, email: true, data: true },
        });
        const reset = type === MailTypes.resetPassword;
        const token = jsonwebtoken_1.default.sign({
            typ: reset ? "password_reset" : "email_verify",
            uid: id,
            email: user?.email,
            ph: node_crypto_1.default
                .createHash("sha256")
                .update(user?.data?.hash ?? "")
                .digest("base64url")
                .slice(0, 16),
        }, Token_1.JwtKeypairManager.keypair.privateKey, { algorithm: "ES512", expiresIn: reset ? "1h" : "7d" });
        return `${publicOrigin()}/${reset ? "reset" : "verify"}#token=${token}`;
    },
    /**
     *
     * @param type the MailType to send
     * @param user the user to address it to
     * @param email the email to send it to
     * @returns
     */
    sendMail: async function (type, user, email) {
        if (!this.transporter) {
            console.log(`[Email] Skipped ${type} delivery for user ${user.id}: no email provider configured`);
            return;
        }
        const htmlTemplateNames = {
            verifyEmail: "verify_email.html",
            resetPassword: "password_reset_request.html",
            changePassword: "password_changed.html",
        };
        const textTemplateNames = {
            verifyEmail: "verify_email.txt",
            resetPassword: "password_reset_request.txt",
            changePassword: "password_changed.txt",
        };
        const htmlTemplate = await promises_1.default.readFile(node_path_1.default.join(ASSET_FOLDER_PATH, "email_templates", htmlTemplateNames[type]), { encoding: "utf-8" });
        const textTemplate = await promises_1.default.readFile(node_path_1.default.join(ASSET_FOLDER_PATH, "email_templates", textTemplateNames[type]), { encoding: "utf-8" });
        // replace email template placeholders
        const html = this.doReplacements(htmlTemplate, user, 
        // password change emails don't have links
        type != MailTypes.changePassword ? await this.generateLink(type, user.id) : undefined);
        const text = this.doReplacements(textTemplate, user, 
        // password change emails don't have links
        type != MailTypes.changePassword ? await this.generateLink(type, user.id) : undefined);
        // extract the title from the email template to use as the email subject
        const subject = html.match(/<title>(.*)<\/title>/)?.[1] || "";
        const message = {
            from: Config_1.Config.get().email.senderAddress || Config_1.Config.get().general.correspondenceEmail || "noreply@localhost",
            to: email,
            subject,
            text,
            html,
        };
        return this.transporter.sendMail(message);
    },
    /**
     * Sends an email to the user with a link to verify their email address
     */
    sendVerifyEmail: async function (user, email) {
        return this.sendMail(MailTypes.verifyEmail, user, email);
    },
    /**
     * Sends an email to the user with a link to reset their password
     */
    sendResetPassword: async function (user, email) {
        return this.sendMail(MailTypes.resetPassword, user, email);
    },
    /**
     * Sends an email to the user notifying them that their password has been changed
     */
    sendPasswordChanged: async function (user, email) {
        return this.sendMail(MailTypes.changePassword, user, email);
    },
};
//# sourceMappingURL=index.js.map