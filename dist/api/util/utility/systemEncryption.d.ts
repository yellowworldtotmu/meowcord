import { KeyObject } from "node:crypto";
import { User } from "@spacebar/database";
import { E2eeEnvelope } from "@spacebar/schemas";
export declare class SystemRecipientNotReady extends Error {
    constructor();
}
export interface SystemFileMeta {
    name: string;
    filename: string;
    content_type: string;
    size: number;
    key: string;
    iv: string;
}
export interface SystemCardEmbed {
    type: "safety_system_notification" | "safety_policy_notice";
    fields: {
        name: string;
        value: string;
    }[];
}
export interface SystemPayload {
    content: string;
    attachments?: SystemFileMeta[];
    embeds?: SystemCardEmbed[];
}
export interface EncryptedSystemFile {
    fieldname: string;
    originalname: string;
    mimetype: string;
    buffer: Buffer;
    meta: SystemFileMeta;
}
interface ManagedSender {
    deviceId: string;
    signing: KeyObject;
    identityPublic: string;
    signingPublic: string;
    prekeyPublic: string;
}
export declare const ensureSystemSender: (sender: User) => Promise<ManagedSender>;
export declare const encryptSystemPayload: (sender: User, members: string[], channelId: string, nonce: string, payload: SystemPayload) => Promise<E2eeEnvelope>;
export declare const encryptSystemFiles: (files: Pick<Express.Multer.File, "fieldname" | "originalname" | "mimetype" | "buffer">[]) => EncryptedSystemFile[];
export declare function sealSystemSpool(sender: User, announcementId: string, value: string): Promise<Buffer>;
export declare function openSystemSpool(sender: User, announcementId: string, value: Buffer): Promise<string>;
export {};
//# sourceMappingURL=systemEncryption.d.ts.map