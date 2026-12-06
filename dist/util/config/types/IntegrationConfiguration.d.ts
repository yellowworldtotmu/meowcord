export declare class IntegrationConfiguration {
    gifs: GifIntegrationConfiguration;
}
export declare class GifIntegrationConfiguration {
    enabled: boolean;
    defaultProvider: "klipy" | "tenor";
    klipy: GenericGifIntegrationConfiguration;
    tenor: GenericGifIntegrationConfiguration;
}
export declare class GenericGifIntegrationConfiguration {
    enabled: boolean;
    apiKey?: string;
    apiKeyPath?: string;
}
//# sourceMappingURL=IntegrationConfiguration.d.ts.map