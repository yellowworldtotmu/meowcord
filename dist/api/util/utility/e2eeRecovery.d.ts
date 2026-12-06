import { E2eeKeyBackup } from "@spacebar/database";
type RecoveryBackup = Pick<E2eeKeyBackup, "identity_key" | "wrapped_identity" | "backup_public_key" | "backup_key_signature" | "wrapped_backup_key">;
export declare function sealRecoverySecret(userId: string, identityKey: string, backupPublicKey: string, secret: string): Promise<string>;
export declare function openRecoverySecret(userId: string, identityKey: string, backupPublicKey: string, sealed: string): Promise<string>;
export declare function validateBackupSecret(userId: string, backup: RecoveryBackup, secret: string): boolean;
export declare function recoveryProof(userId: string, identityKey: string, version: number, deviceId: string, secret: string): string;
export {};
//# sourceMappingURL=e2eeRecovery.d.ts.map