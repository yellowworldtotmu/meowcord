import { Message, User } from "@spacebar/database";
import { uploadMessageFiles } from "@spacebar/util";
import { Embed, Reaction } from "@spacebar/schemas";
import { EncryptedSystemFile } from "./systemEncryption";
declare const ACCOUNTS: {
    readonly official: {
        readonly username: "official";
        readonly name: () => string;
        readonly system: true;
        readonly bot: false;
    };
    readonly appeals: {
        readonly username: "appeals";
        readonly name: () => string;
        readonly system: false;
        readonly bot: true;
    };
};
export type SystemAccountKind = keyof typeof ACCOUNTS;
export declare function getSystemAccount(kind: SystemAccountKind): Promise<User>;
export declare const isSystemAccount: (user_id: string) => Promise<boolean>;
type SystemDMFile = Parameters<typeof uploadMessageFiles>[1][number];
export interface SystemDMMessage {
    content?: string;
    embeds?: Embed[];
    reactions?: Reaction[];
    files?: SystemDMFile[];
    encryptedFiles?: EncryptedSystemFile[];
    id?: string;
}
export declare function sendSystemDM(kind: SystemAccountKind, recipientId: string, message: SystemDMMessage): Promise<Message>;
export declare function sendEncryptedSystemDM(sender: User, recipientId: string, message: SystemDMMessage): Promise<Message>;
export {};
//# sourceMappingURL=systemAccounts.d.ts.map