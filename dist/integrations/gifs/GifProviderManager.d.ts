import type { IGifProvider } from "./IGifProvider";
export declare class GifProviderManager {
    private static _providers;
    static init(): Promise<void>;
    static getProvider(id: string): IGifProvider;
    static findProvider(id?: string): IGifProvider | undefined;
    static getProviders(): {
        [key: string]: {
            available: boolean;
        };
    };
}
//# sourceMappingURL=GifProviderManager.d.ts.map