export declare class ExternalRequestConfiguration {
    discordDecorations: boolean;
    discordAssetFallback: boolean;
    discordClientAssets: boolean;
    discordGames: boolean;
    discordTemplates: boolean;
    discordStickerPacks: boolean;
    discordBadDomains: boolean;
    steamAssetFallback: boolean;
    thirdParty: boolean;
}
export declare function isDiscordDecorationAsset(pathname: string): boolean;
export declare function allowsCdnUpstream(policy: ExternalRequestConfiguration, raw: string): boolean;
//# sourceMappingURL=ExternalRequestConfiguration.d.ts.map