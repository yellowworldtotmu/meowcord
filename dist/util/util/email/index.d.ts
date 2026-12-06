import { User } from "../../../database/entities";
import { IEmailClient } from "./clients/IEmailClient";
export declare enum MailTypes {
    verifyEmail = "verifyEmail",
    resetPassword = "resetPassword",
    changePassword = "changePassword"
}
export declare const Email: {
    transporter: IEmailClient | null;
    init: () => Promise<void>;
    generateLink: (type: Omit<MailTypes, "changePassword">, id: string) => Promise<string>;
    sendMail: (type: MailTypes, user: User, email: string) => Promise<void>;
    sendVerifyEmail: (user: User, email: string) => Promise<void>;
    sendResetPassword: (user: User, email: string) => Promise<void>;
    sendPasswordChanged: (user: User, email: string) => Promise<void>;
    doReplacements: (template: string, user: User, actionUrl?: string, ipInfo?: {
        ip: string;
        city: string;
        region: string;
        country_name: string;
    }) => string;
};
//# sourceMappingURL=index.d.ts.map