export interface BaseVoiceRegion {
    id: string;
    name: string;
    vip: boolean;
    custom: boolean;
    deprecated: boolean;
}
export interface ConfigVoiceRegion extends BaseVoiceRegion {
    endpoint: string;
    location?: {
        latitude: number;
        longitude: number;
    };
    vip: boolean;
    custom: boolean;
    deprecated: boolean;
}
export interface VoiceRegionResponse extends BaseVoiceRegion {
    optimal: boolean;
}
export type VoiceRegionListResponse = VoiceRegionResponse[];
//# sourceMappingURL=VoiceRegion.d.ts.map