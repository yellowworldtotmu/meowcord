import { E2eeBackupKdf, E2eeBackupMode, E2eeBackupResponse, E2eeDeviceResponse, E2eeDeviceStatus } from "@spacebar/schemas";
import { BaseClassWithoutId } from "./BaseClass";
import { User } from "./User";
export declare class E2eeIdentity extends BaseClassWithoutId {
    user_id: string;
    user: User;
    public_key: string;
    previous_key: string | null;
    rotation_signature: string | null;
    created_at: Date;
}
export declare class E2eeDevice extends BaseClassWithoutId {
    id: string;
    user_id: string;
    user: User;
    signing_key: string;
    identity_signature: string | null;
    status: E2eeDeviceStatus;
    name: string | null;
    prekey_id: number;
    prekey_public: string;
    prekey_signature: string;
    prekey_updated_at: Date;
    created_at: Date;
    revoked_at: Date | null;
    session_id: string | null;
    toPublic(): E2eeDeviceResponse;
}
export declare class E2eeKeyBackup extends BaseClassWithoutId {
    user_id: string;
    user: User;
    version: number;
    mode: E2eeBackupMode;
    kdf: E2eeBackupKdf;
    salt: string;
    wrapped_secret: string | null;
    identity_key: string;
    wrapped_identity: string;
    backup_public_key: string;
    backup_key_signature: string;
    wrapped_backup_key: string;
    updated_at: Date;
    trust: string | null;
    trust_version: number;
    toPublic(): E2eeBackupResponse;
}
export declare class E2eeBackupKey extends BaseClassWithoutId {
    user_id: string;
    message_id: string;
    user: User;
    enc: string;
    wrapped: string;
    created_at: Date;
}
export declare class E2eeRecovery extends BaseClassWithoutId {
    user_id: string;
    user: User;
    identity_key: string;
    backup_public_key: string;
    backup_version: number;
    encrypted_secret: string;
    updated_at: Date;
}
//# sourceMappingURL=E2ee.d.ts.map