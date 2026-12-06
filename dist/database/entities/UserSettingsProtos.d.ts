import { EntityManager } from "typeorm";
import { BaseClassWithoutId } from "./BaseClass";
import { User } from "./User";
import { FrecencyUserSettings, PreloadedUserSettings } from "discord-protos";
export declare class UserSettingsProtos extends BaseClassWithoutId {
    user: User;
    user_id: string;
    _userSettings: string | undefined;
    _frecencySettings: string | undefined;
    bigintReplacer(_key: string, value: unknown): unknown;
    bigintReviver(_key: string, value: unknown): unknown;
    get userSettings(): PreloadedUserSettings | undefined;
    set userSettings(value: PreloadedUserSettings | undefined);
    get frecencySettings(): FrecencyUserSettings | undefined;
    set frecencySettings(value: FrecencyUserSettings | undefined);
    commitUserSettings(settings: PreloadedUserSettings, clientVersion?: number): Promise<PreloadedUserSettings>;
    stageUserSettings(settings: PreloadedUserSettings, clientVersion?: number): void;
    announceUserSettings(): Promise<void>;
    private static locks;
    static withLock<T>(user_id: string, fn: () => Promise<T>): Promise<T>;
    static getOrDefault(user_id: string, save?: boolean, manager?: EntityManager): Promise<UserSettingsProtos>;
}
//# sourceMappingURL=UserSettingsProtos.d.ts.map