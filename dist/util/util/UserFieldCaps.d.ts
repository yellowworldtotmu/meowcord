export declare const UserFieldCaps: {
    readonly username: 32;
    readonly globalName: 32;
    readonly nick: 32;
    readonly customStatusText: 128;
    readonly customStatusEmojiName: 32;
    readonly clientInfo: 128;
    readonly memberQuery: 100;
    readonly memberRequestNonce: 32;
    readonly memberRequestUserIds: 100;
    readonly guildSettingsBulk: 1000;
    readonly widgetText: 256;
    readonly widgetItems: 50;
};
export declare function textLength(value: string): number;
export declare function clampText(value: unknown, max: number): string | undefined;
export declare function exceedsLength(value: unknown, max: number): boolean;
export declare function assertMaxLength(field: string, value: unknown, max: number): void;
export declare function findOversizedField(value: unknown, maxText: number, maxItems: number, path?: string, depth?: number): string | null;
//# sourceMappingURL=UserFieldCaps.d.ts.map