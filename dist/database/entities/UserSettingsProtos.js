"use strict";
var UserSettingsProtos_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsProtos = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const discord_protos_1 = require("discord-protos");
const util_1 = require("@spacebar/util");
let UserSettingsProtos = class UserSettingsProtos extends BaseClass_1.BaseClassWithoutId {
    static { UserSettingsProtos_1 = this; }
    user;
    user_id;
    _userSettings;
    _frecencySettings;
    // @Column({nullable: true, type: "simple-json"})
    // testSettings: {};
    bigintReplacer(_key, value) {
        if (typeof value === "bigint") {
            return value.toString();
        }
        else if (value instanceof Uint8Array) {
            return {
                __type: "Uint8Array",
                data: Array.from(value)
                    .map((b) => b.toString(16).padStart(2, "0"))
                    .join(""),
            };
        }
        else {
            return value;
        }
    }
    bigintReviver(_key, value) {
        if (typeof value === "string" && /^\d+n$/.test(value)) {
            return BigInt(value.slice(0, -1));
        }
        else if (typeof value === "object" && value !== null && "__type" in value) {
            if (value.__type === "Uint8Array" && "data" in value) {
                return new Uint8Array(value.data.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)));
            }
        }
        return value;
    }
    get userSettings() {
        if (!this._userSettings)
            return undefined;
        return discord_protos_1.PreloadedUserSettings.fromJson(JSON.parse(this._userSettings, this.bigintReviver));
    }
    set userSettings(value) {
        if (value) {
            // this._userSettings = JSON.stringify(value, this.bigintReplacer);
            this._userSettings = discord_protos_1.PreloadedUserSettings.toJsonString(value);
        }
        else {
            this._userSettings = undefined;
        }
    }
    get frecencySettings() {
        if (!this._frecencySettings)
            return undefined;
        return discord_protos_1.FrecencyUserSettings.fromJson(JSON.parse(this._frecencySettings, this.bigintReviver));
    }
    set frecencySettings(value) {
        if (value) {
            this._frecencySettings = JSON.stringify(value, this.bigintReplacer);
        }
        else {
            this._frecencySettings = undefined;
        }
    }
    async commitUserSettings(settings, clientVersion) {
        this.stageUserSettings(settings, clientVersion);
        await this.save();
        await this.announceUserSettings();
        return settings;
    }
    stageUserSettings(settings, clientVersion) {
        settings.versions = {
            clientVersion: clientVersion ?? settings.versions?.clientVersion ?? 0,
            serverVersion: settings.versions?.serverVersion ?? 0,
            dataVersion: (settings.versions?.dataVersion ?? 0) + 1,
        };
        this.userSettings = settings;
    }
    async announceUserSettings() {
        const settings = this.userSettings;
        await (0, util_1.emitEvent)({
            user_id: this.user_id,
            event: "USER_SETTINGS_PROTO_UPDATE",
            data: {
                settings: {
                    proto: discord_protos_1.PreloadedUserSettings.toBase64(settings),
                    type: 1,
                },
                json_settings: {
                    proto: discord_protos_1.PreloadedUserSettings.toJson(settings),
                    type: "user_settings",
                },
                partial: false,
            },
        });
    }
    static locks = new Map();
    static async withLock(user_id, fn) {
        const run = (UserSettingsProtos_1.locks.get(user_id) ?? Promise.resolve()).then(fn, fn);
        const tail = run.catch(() => undefined);
        UserSettingsProtos_1.locks.set(user_id, tail);
        try {
            return await run;
        }
        finally {
            if (UserSettingsProtos_1.locks.get(user_id) === tail)
                UserSettingsProtos_1.locks.delete(user_id);
        }
    }
    static async getOrDefault(user_id, save = false, manager = UserSettingsProtos_1.getRepository().manager) {
        await manager.findOneOrFail(User_1.User, {
            where: { id: user_id },
            select: { settings: true },
        });
        let userSettings = await manager.findOne(UserSettingsProtos_1, {
            where: { user_id },
        });
        let modified = false;
        if (!userSettings) {
            await manager.createQueryBuilder().insert().into(UserSettingsProtos_1).values({ user_id }).orIgnore().execute();
            userSettings = await manager.findOneOrFail(UserSettingsProtos_1, { where: { user_id } });
            modified = true;
        }
        if (!userSettings.userSettings) {
            userSettings.userSettings = discord_protos_1.PreloadedUserSettings.create({
                versions: {
                    dataVersion: 0,
                    clientVersion: 0,
                    serverVersion: 0,
                },
            });
            modified = true;
        }
        if (!userSettings.frecencySettings) {
            userSettings.frecencySettings = discord_protos_1.FrecencyUserSettings.create({
                versions: {
                    dataVersion: 0,
                    clientVersion: 0,
                    serverVersion: 0,
                },
            });
            modified = true;
        }
        if (modified && save)
            userSettings = await manager.save(userSettings);
        return userSettings;
    }
};
exports.UserSettingsProtos = UserSettingsProtos;
tslib_1.__decorate([
    (0, typeorm_1.OneToOne)(() => User_1.User, {
        cascade: true,
        orphanedRowAction: "delete",
        eager: false,
    }),
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_user_settings_proto_user_id" }),
    tslib_1.__metadata("design:type", User_1.User)
], UserSettingsProtos.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], UserSettingsProtos.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: String, name: "userSettings" }),
    tslib_1.__metadata("design:type", Object)
], UserSettingsProtos.prototype, "_userSettings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: String, name: "frecencySettings" }),
    tslib_1.__metadata("design:type", Object)
], UserSettingsProtos.prototype, "_frecencySettings", void 0);
exports.UserSettingsProtos = UserSettingsProtos = UserSettingsProtos_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "user_settings_protos",
    })
], UserSettingsProtos);
//# sourceMappingURL=UserSettingsProtos.js.map