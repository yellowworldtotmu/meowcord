import { BaseClassWithoutId } from "./BaseClass";
import { DiscoveryCategory } from "@spacebar/schemas";
export declare class Categories extends BaseClassWithoutId {
    id: number;
    name: string;
    localizations: CategoryLocalization;
    is_primary: boolean;
    icon?: string;
    toDiscoveryCategory(locale?: string): DiscoveryCategory;
}
export type CategoryLocalization = {
    [locale: string]: string;
};
//# sourceMappingURL=Categories.d.ts.map