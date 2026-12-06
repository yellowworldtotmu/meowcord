"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseClass = exports.BaseClassWithoutId = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const Database_1 = require("../Database");
const Snowflake_1 = require("@spacebar/util/util/Snowflake");
const OrmUtils_1 = require("../../util/imports/OrmUtils");
const Decorators_1 = require("@spacebar/util/util/Decorators");
class BaseClassWithoutId extends typeorm_1.BaseEntity {
    get construct() {
        return this.constructor;
    }
    // stores custom annotations we may stick on the properties
    [Decorators_1.annotationsKey];
    // retrieves the custom annotations as its not super straight forward
    get_annotations() {
        return Object.getPrototypeOf(this)[Decorators_1.annotationsKey];
    }
    // Loops through all the keys and compares it to annotations. If the RemoveEmpty is there it sets the value to undefined if null
    clean_data() {
        const annotations = this.get_annotations();
        if (annotations == undefined || annotations.length > 0)
            //prevent errors if there are no annotations on an object
            return;
        for (const key in this) {
            if (key in this && // This object has this property, should never fail but better to be safe
                key in annotations && // If this property has an annotation
                annotations[key].indexOf("JsonRemoveEmpty") > -1 && // if one of the annotations is JsonRemoveEmpty
                (this[key] == null || // If this property is null
                    (typeof this[key] == "object" && Object.keys(this[key]).length == 0))) {
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                this[key] = undefined; // set to undefined to remove
            }
            if (key in this && // This object has this property, should never fail but better to be safe
                key in annotations && // If this property has an annotation
                annotations[key].indexOf("JsonNumber") > -1 && // if one of the annotations is JsonRemoveEmpty
                typeof this[key] == "string" // and its a String
            ) {
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                this[key] = Number(this[key]); // convert string back to number
            }
        }
        return this;
    }
    get metadata() {
        return (0, Database_1.getDatabase)()?.getMetadata(this.construct);
    }
    assign(props) {
        OrmUtils_1.OrmUtils.mergeDeep(this, props);
        return this;
    }
    // TODO: fix eslint
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    toJSON() {
        this.clean_data();
        return Object.fromEntries(
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        this.metadata.columns // @ts-ignore
            .map((x) => [x.propertyName, this[x.propertyName]])
            .concat(
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        this.metadata.relations.map((x) => [
            x.propertyName,
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore
            this[x.propertyName],
        ])));
    }
    static increment(conditions, propertyPath, value) {
        const repository = this.getRepository();
        return repository.increment(conditions, propertyPath, value);
    }
    static decrement(conditions, propertyPath, value) {
        const repository = this.getRepository();
        return repository.decrement(conditions, propertyPath, value);
    }
    async insert() {
        await (0, Database_1.getDatabase)().getRepository(this.construct).insert(this);
        return this;
    }
}
exports.BaseClassWithoutId = BaseClassWithoutId;
class BaseClass extends BaseClassWithoutId {
    id = Snowflake_1.Snowflake.generate();
    _do_validate() {
        if (!this.id)
            this.id = Snowflake_1.Snowflake.generate();
    }
}
exports.BaseClass = BaseClass;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], BaseClass.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.BeforeUpdate)(),
    (0, typeorm_1.BeforeInsert)(),
    tslib_1.__metadata("design:type", Function),
    tslib_1.__metadata("design:paramtypes", []),
    tslib_1.__metadata("design:returntype", void 0)
], BaseClass.prototype, "_do_validate", null);
//# sourceMappingURL=BaseClass.js.map