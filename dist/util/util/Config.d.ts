import { ConfigValue } from "../config";
export declare class Config {
    static init(force?: boolean): Promise<ConfigValue>;
    static refresh(overrides?: object): Promise<ConfigValue>;
    static insertMissing(): Promise<number>;
    static readSecret(name: string): Promise<string>;
    static get(): ConfigValue;
    static set(val: Partial<ConfigValue>): Promise<ConfigValue> | undefined;
}
//# sourceMappingURL=Config.d.ts.map