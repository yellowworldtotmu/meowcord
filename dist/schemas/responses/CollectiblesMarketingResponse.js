"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefTargetBackground = exports.TargetBackgroundReferenceInteraction = exports.TargetBackgroundReference = exports.NameplateMarketingItem = exports.AvatarDecorationMarketingItem = exports.CollectiblesMarketingItem = exports.CollectiblesMarketingResponse = void 0;
class CollectiblesMarketingResponse {
    marketings;
}
exports.CollectiblesMarketingResponse = CollectiblesMarketingResponse;
class CollectiblesMarketingItem {
    type;
    version;
    title;
    body;
}
exports.CollectiblesMarketingItem = CollectiblesMarketingItem;
class AvatarDecorationMarketingItem extends CollectiblesMarketingItem {
    // CDN URL to the avatar decoration
    avatar;
    // Asset IDs
    decorations;
    dismissible_content; // Is this a generic property?
    ref_target_background;
}
exports.AvatarDecorationMarketingItem = AvatarDecorationMarketingItem;
class NameplateMarketingItem extends CollectiblesMarketingItem {
    asset;
    popout_asset;
}
exports.NameplateMarketingItem = NameplateMarketingItem;
class TargetBackgroundReference {
    light;
    dark;
}
exports.TargetBackgroundReference = TargetBackgroundReference;
class TargetBackgroundReferenceInteraction {
    resting;
    hovered;
}
exports.TargetBackgroundReferenceInteraction = TargetBackgroundReferenceInteraction;
class RefTargetBackground {
    style;
    asset;
}
exports.RefTargetBackground = RefTargetBackground;
//# sourceMappingURL=CollectiblesMarketingResponse.js.map