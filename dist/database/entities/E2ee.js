"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeRecovery = exports.E2eeBackupKey = exports.E2eeKeyBackup = exports.E2eeDevice = exports.E2eeIdentity = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
let E2eeIdentity = class E2eeIdentity extends BaseClass_1.BaseClassWithoutId {
    user_id;
    user;
    public_key;
    previous_key;
    rotation_signature;
    created_at;
};
exports.E2eeIdentity = E2eeIdentity;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeIdentity.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_e2ee_identity_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], E2eeIdentity.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeIdentity.prototype, "public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeIdentity.prototype, "previous_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeIdentity.prototype, "rotation_signature", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeIdentity.prototype, "created_at", void 0);
exports.E2eeIdentity = E2eeIdentity = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "e2ee_identities",
    })
], E2eeIdentity);
let E2eeDevice = class E2eeDevice extends BaseClass_1.BaseClassWithoutId {
    id;
    user_id;
    user;
    signing_key;
    identity_signature;
    status;
    name;
    prekey_id;
    prekey_public;
    prekey_signature;
    prekey_updated_at;
    created_at;
    revoked_at;
    session_id;
    toPublic() {
        return {
            device_id: this.id,
            signing_key: this.signing_key,
            identity_signature: this.identity_signature,
            status: this.status,
            name: this.name,
            prekey: {
                id: this.prekey_id,
                public_key: this.prekey_public,
                signature: this.prekey_signature,
            },
            created_at: this.created_at.toISOString(),
            revoked_at: this.revoked_at?.toISOString() ?? null,
        };
    }
};
exports.E2eeDevice = E2eeDevice;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_e2ee_device_user_id"),
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_e2ee_device_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], E2eeDevice.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "signing_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeDevice.prototype, "identity_signature", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeDevice.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], E2eeDevice.prototype, "prekey_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "prekey_public", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeDevice.prototype, "prekey_signature", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeDevice.prototype, "prekey_updated_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeDevice.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeDevice.prototype, "revoked_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeDevice.prototype, "session_id", void 0);
exports.E2eeDevice = E2eeDevice = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "e2ee_devices",
    })
], E2eeDevice);
let E2eeKeyBackup = class E2eeKeyBackup extends BaseClass_1.BaseClassWithoutId {
    user_id;
    user;
    version;
    mode;
    kdf;
    salt;
    wrapped_secret;
    identity_key;
    wrapped_identity;
    backup_public_key;
    backup_key_signature;
    wrapped_backup_key;
    updated_at;
    trust;
    trust_version;
    toPublic() {
        return {
            version: this.version,
            mode: this.mode,
            kdf: this.kdf,
            salt: this.salt,
            wrapped_secret: this.wrapped_secret,
            identity_key: this.identity_key,
            wrapped_identity: this.wrapped_identity,
            backup_public_key: this.backup_public_key,
            backup_key_signature: this.backup_key_signature,
            wrapped_backup_key: this.wrapped_backup_key,
            updated_at: this.updated_at.toISOString(),
            trust: { version: this.trust_version, data: this.trust },
        };
    }
};
exports.E2eeKeyBackup = E2eeKeyBackup;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_e2ee_key_backup_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], E2eeKeyBackup.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], E2eeKeyBackup.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "mode", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], E2eeKeyBackup.prototype, "kdf", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "salt", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeKeyBackup.prototype, "wrapped_secret", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "identity_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "wrapped_identity", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "backup_public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "backup_key_signature", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeKeyBackup.prototype, "wrapped_backup_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeKeyBackup.prototype, "updated_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], E2eeKeyBackup.prototype, "trust", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], E2eeKeyBackup.prototype, "trust_version", void 0);
exports.E2eeKeyBackup = E2eeKeyBackup = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "e2ee_key_backups",
    })
], E2eeKeyBackup);
let E2eeBackupKey = class E2eeBackupKey extends BaseClass_1.BaseClassWithoutId {
    user_id;
    message_id;
    user;
    enc;
    wrapped;
    created_at;
};
exports.E2eeBackupKey = E2eeBackupKey;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeBackupKey.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeBackupKey.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_e2ee_backup_key_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], E2eeBackupKey.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeBackupKey.prototype, "enc", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeBackupKey.prototype, "wrapped", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeBackupKey.prototype, "created_at", void 0);
exports.E2eeBackupKey = E2eeBackupKey = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "e2ee_backup_keys",
    })
], E2eeBackupKey);
let E2eeRecovery = class E2eeRecovery extends BaseClass_1.BaseClassWithoutId {
    user_id;
    user;
    identity_key;
    backup_public_key;
    backup_version;
    encrypted_secret;
    updated_at;
};
exports.E2eeRecovery = E2eeRecovery;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], E2eeRecovery.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_e2ee_recovery_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], E2eeRecovery.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeRecovery.prototype, "identity_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeRecovery.prototype, "backup_public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], E2eeRecovery.prototype, "backup_version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], E2eeRecovery.prototype, "encrypted_secret", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], E2eeRecovery.prototype, "updated_at", void 0);
exports.E2eeRecovery = E2eeRecovery = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "e2ee_recovery" })
], E2eeRecovery);
//# sourceMappingURL=E2ee.js.map