import { DecorationSkuResolver } from "@spacebar/util";
export declare const clearMappingCaches: () => void;
export declare const forgetMappings: (localIds: string[]) => void;
export declare const normalize: <T>(value: T) => T;
export declare function canonicalIds(localIds: Iterable<string>): Promise<Map<string, string>>;
export declare const canonicalOf: (localId: string) => Promise<string>;
export declare function localIds(canonicals: Iterable<string>, options?: {
    create?: boolean;
    sender?: string;
}): Promise<Map<string, string>>;
export declare function localReferences(text: string): Promise<string>;
export declare const localOf: (canonical: string, create?: boolean) => Promise<string | null>;
export declare function toWire<T>(value: T): Promise<T>;
export interface WireUser {
    local_id: string;
    canonical: string;
    instance: string;
    object: Record<string, unknown>;
    trusted?: boolean;
}
export declare const localDecorationSkus: (sender: string) => DecorationSkuResolver;
export declare function fromWire<T>(value: T, sender: string, onUsers?: (users: WireUser[]) => Promise<void>): Promise<T>;
//# sourceMappingURL=federationIds.d.ts.map