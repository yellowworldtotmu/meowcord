import { BaseClassWithoutId } from "@spacebar/database";
export declare const annotationsKey: unique symbol;
export declare function initAnnotationMetadata(target: BaseClassWithoutId, propertyKey: string): void;
export declare function addAnnotationMetadata(target: BaseClassWithoutId, propertyKey: string, annotation: string): void;
export declare function JsonRemoveEmpty(target: BaseClassWithoutId, propertyKey: string): void;
export declare function JsonNumber(target: BaseClassWithoutId, propertyKey: string): void;
//# sourceMappingURL=Decorators.d.ts.map