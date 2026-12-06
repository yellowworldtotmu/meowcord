import { FindOptionsSelect } from "typeorm";
export declare class OrmUtils {
    private static isPlainObject;
    private static mergeArrayKey;
    private static mergeObjectKey;
    private static merge;
    /**
     * Deep Object.assign.
     */
    static mergeDeep(target: any, ...sources: any[]): any;
    static keysToObject(keys: string[]): FindOptionsSelect<any>;
}
//# sourceMappingURL=OrmUtils.d.ts.map