import { NextFunction, Request, Response } from "express";
import { EntityManager } from "typeorm";
import { Channel, E2eeDevice, Message, User } from "@spacebar/database";
import { ApiError } from "@spacebar/util";
import { ChannelType, E2eeDeviceResponse, E2eeDeviceStatus, E2eeUserKeysResponse } from "@spacebar/schemas";
import { MessageOptions } from "@spacebar/util/dtos/MessageOptions";
export declare const E2EE_FALLBACK_CONTENT = "\uD83D\uDD12 Encrypted message";
export declare const E2EE_ALGORITHM = "x25519-hpke-aes256gcm-ed25519";
export declare const E2EE_MAX_MENTIONS = 100;
export declare const e2eeLimits: () => import("../../../util/config/types").E2eeLimits;
export declare const E2eeErrors: {
    DEVICE_MISMATCH: ApiError;
    REQUIRED: ApiError;
    INVALID_ENVELOPE: ApiError;
    UNSUPPORTED: ApiError;
    NOT_ENABLED: ApiError;
    UNKNOWN_DEVICE: ApiError;
    RECIPIENT_NO_DEVICES: ApiError;
    IDENTITY_EXISTS: ApiError;
    INVALID_SIGNATURE: ApiError;
    NO_IDENTITY: ApiError;
    CANNOT_DISABLE: ApiError;
    BACKUP_CONFLICT: ApiError;
    NO_BACKUP: ApiError;
    INVALID_BACKUP: ApiError;
    INVALID_LINK: ApiError;
    PLAINTEXT_ATTACHMENT: ApiError;
};
export declare const e2eeRateLimit: (bucket: string, count: number | (() => number), window: number) => (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
export declare const decodeKey: (value: string, length: number) => Buffer<ArrayBuffer> | null;
export declare const e2eeDeviceId: (signingKey: string) => string;
export declare const e2eeDeviceMessage: (userId: string, deviceId: string, signingKey: string) => string;
export declare const e2eePrekeyMessage: (deviceId: string, prekeyId: number, publicKey: string) => string;
export declare const e2eeRotationMessage: (userId: string, previousKey: string, nextKey: string) => string;
export declare const e2eeBackupKeyMessage: (userId: string, publicKey: string) => string;
export declare function localE2eeUserKeys(ids: string[]): Promise<Record<string, E2eeUserKeysResponse>>;
export declare function e2eeUserKeys(ids: string[], options?: {
    channel_id?: string;
}): Promise<Record<string, E2eeUserKeysResponse>>;
export interface E2eeDeviceRecord {
    id: string;
    user_id: string;
    status: E2eeDeviceStatus;
    prekey_id: number;
    signing_key: string;
    revoked_at: Date | null;
}
export declare function e2eeDevicesOf(userIds: string[], options?: {
    force?: boolean;
    channel_id?: string;
}): Promise<E2eeDeviceRecord[]>;
export declare function revokeE2eeDevices(devices: E2eeDevice[]): Promise<void>;
export declare function endE2eeDeviceSession(device: E2eeDevice, keep: string | undefined, origin: string): Promise<void>;
export declare function pruneE2eeDevices(userId: string): Promise<boolean>;
export declare function withE2eeSessions(userId: string, devices: E2eeDeviceResponse[]): Promise<({
    device_id: string;
    signing_key: string;
    identity_signature: string | null;
    status: E2eeDeviceStatus;
    name: string | null;
    prekey: import("@spacebar/schemas").E2eePrekeySchema;
    created_at: string;
    revoked_at?: string | null;
    session: null;
} | {
    device_id: string;
    signing_key: string;
    identity_signature: string | null;
    status: E2eeDeviceStatus;
    name: string | null;
    prekey: import("@spacebar/schemas").E2eePrekeySchema;
    created_at: string;
    revoked_at?: string | null;
    session: {
        signed_in: boolean;
        last_seen: string | null;
        os: string | null;
        browser: string | null;
        location: string | null;
    };
})[]>;
export declare const verifyEd25519: (publicKey: string, message: string, signature: string) => boolean;
export declare const isE2eeChannelType: (type: ChannelType) => type is ChannelType.DM | ChannelType.GROUP_DM;
export declare function e2eeChannelIdsFor(userId: string): Promise<string[]>;
export declare function emitE2eeUserEvent(event: "E2EE_DEVICES_UPDATE" | "E2EE_IDENTITY_UPDATE", userId: string): Promise<void>;
export declare function revokeStaleE2eeDevices(userId: string): Promise<void>;
export declare function sharesE2eeContext(userId: string, others: string[]): Promise<Set<string>>;
export declare function applyE2eeToMessage(opts: MessageOptions, channel: Channel, message: Message): Promise<void>;
export declare function withE2eeMutation<T>(userId: string, operation: (manager: EntityManager, user: User) => Promise<T>): Promise<T>;
//# sourceMappingURL=e2ee.d.ts.map