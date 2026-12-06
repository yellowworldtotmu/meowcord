export declare class CollectiblesMarketingResponse {
    marketings: {
        [key: string]: CollectiblesMarketingItem;
    };
}
export declare class CollectiblesMarketingItem {
    type: number;
    version: number;
    title: string;
    body: string;
}
export declare class AvatarDecorationMarketingItem extends CollectiblesMarketingItem {
    type: 0;
    avatar: string;
    decorations: string[];
    dismissible_content: number;
    ref_target_background: RefTargetBackground;
}
export declare class NameplateMarketingItem extends CollectiblesMarketingItem {
    type: 2;
    asset: string;
    popout_asset: string;
}
export declare class TargetBackgroundReference {
    light: string | null;
    dark: string | null;
}
export declare class TargetBackgroundReferenceInteraction {
    resting: TargetBackgroundReference;
    hovered: TargetBackgroundReference;
}
export declare class RefTargetBackground {
    style: TargetBackgroundReferenceInteraction;
    asset: TargetBackgroundReferenceInteraction;
}
//# sourceMappingURL=CollectiblesMarketingResponse.d.ts.map