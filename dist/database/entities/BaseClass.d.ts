import { BaseEntity, FindOptionsWhere } from "typeorm";
import { annotationsKey } from "@spacebar/util/util/Decorators";
export declare class BaseClassWithoutId extends BaseEntity {
    private get construct();
    [annotationsKey]: {
        [p: string]: string[];
    };
    get_annotations(): any;
    clean_data(): this | undefined;
    private get metadata();
    assign(props: object): this;
    toJSON(): any;
    static increment<T extends BaseClass>(conditions: FindOptionsWhere<T>, propertyPath: string, value: number | string): Promise<import("typeorm").UpdateResult>;
    static decrement<T extends BaseClass>(conditions: FindOptionsWhere<T>, propertyPath: string, value: number | string): Promise<import("typeorm").UpdateResult>;
    insert(): Promise<this>;
}
export declare class BaseClass extends BaseClassWithoutId {
    id: string;
    _do_validate(): void;
}
//# sourceMappingURL=BaseClass.d.ts.map