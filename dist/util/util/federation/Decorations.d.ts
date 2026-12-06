export declare const DECORATION_FIELD = "avatar_decoration_data";
export declare const COLLECTIBLES_FIELD = "collectibles";
export declare const EFFECT_FIELD = "profile_effect";
export declare const DECORATION_ASSET: RegExp;
export declare const NAMEPLATE_ASSET: RegExp;
export declare const NAMEPLATE_PALETTE: RegExp;
export declare const DECORATION_ART_MAX_BYTES: number;
export declare const RemoteCollectibleType: {
    readonly AVATAR_DECORATION: 0;
    readonly PROFILE_EFFECT: 1;
    readonly NAMEPLATE: 2;
    readonly PROFILE_FRAME: 3;
};
export interface DecorationData {
    asset: string;
    sku_id: string;
    expires_at: number | string | null;
}
export interface NameplateData {
    asset: string;
    sku_id: string;
    label: string;
    palette: string;
    expires_at: number | string | null;
}
export interface ProfileEffectData {
    id: string;
    expires_at: number | string | null;
}
export interface ProfileCollectibleData {
    sku_id: string;
    type: number;
    expires_at: number | string | null;
}
export interface RemoteDecorationRef {
    sku: string;
    asset: string;
    type?: number;
    instance?: string;
}
export declare const decorationKey: (ref: RemoteDecorationRef) => string;
export type DecorationSkuResolver = (wanted: RemoteDecorationRef[]) => Promise<Map<string, string>>;
export declare const readDecoration: (value: unknown, now?: number) => DecorationData | null;
export declare const readNameplate: (value: unknown, now?: number) => NameplateData | null;
export declare const readProfileEffect: (value: unknown, now?: number) => ProfileEffectData | null;
export declare const readCollectibles: (value: unknown, now?: number) => {
    nameplate: NameplateData | null;
} | null;
export declare const remoteSkuOrigin: (value: unknown, sender: string) => {
    sku: string;
    instance: string;
} | null;
export declare const remoteDecorationSku: (value: unknown, sender: string) => string | null;
export declare const readRemoteDecoration: (value: unknown, sender: string, now?: number) => DecorationData | null;
export declare const readRemoteNameplate: (value: unknown, sender: string, now?: number) => NameplateData | null;
export declare const customNameplateAsset: (sku: string) => string;
export declare function localizeDecorations<T>(value: T, sender: string, resolve: DecorationSkuResolver, now?: number): Promise<T>;
export declare const collectibleSkus: (value: unknown) => Set<string>;
export declare function canonicalizeDecorations<T>(value: T, canonical: Map<string, string>, own: string): T;
export declare const localEffectArt: (value: unknown, remoteSku: string, localSku: string, cdnBase: string) => string | null;
export declare const readRemoteProfileEffectItem: (raw: unknown, remoteSku: string, localSku: string, cdnBase: string) => {
    type: 1;
    id: string;
    sku_id: string;
    title: string;
    description: string;
    accessibilityLabel: string;
    animationType: number;
    thumbnailPreviewSrc: string;
    reducedMotionSrc: string;
    staticFrameSrc?: string | undefined;
    effects: {
        src: string;
        loop: boolean;
        height: number;
        width: number;
        duration: number;
        start: number;
        loopDelay: number;
        position: {
            x: number;
            y: number;
        };
        zIndex: number;
        randomizedSources: never[];
    }[];
} | null;
export declare const readRemoteDecorationItem: (raw: unknown, localSku: string) => {
    type: 0;
    sku_id: string;
    asset: string;
    label: string;
} | null;
//# sourceMappingURL=Decorations.d.ts.map