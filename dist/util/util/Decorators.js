"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.annotationsKey = void 0;
exports.initAnnotationMetadata = initAnnotationMetadata;
exports.addAnnotationMetadata = addAnnotationMetadata;
exports.JsonRemoveEmpty = JsonRemoveEmpty;
exports.JsonNumber = JsonNumber;
exports.annotationsKey = Symbol("Annotations");
// Generates an array using the annotationsKey as a property on a class when annotated with the below decorators
function initAnnotationMetadata(target, propertyKey) {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    target[exports.annotationsKey] || (target[exports.annotationsKey] = {});
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    target[exports.annotationsKey][propertyKey] || (target[exports.annotationsKey][propertyKey] = []);
}
// Adds to the generated array on the class with the annotation added.
function addAnnotationMetadata(target, propertyKey, annotation) {
    target[exports.annotationsKey] = {
        ...target[exports.annotationsKey],
        [propertyKey]: [...target[exports.annotationsKey][propertyKey], annotation],
    };
}
function JsonRemoveEmpty(target, propertyKey) {
    initAnnotationMetadata(target, propertyKey);
    addAnnotationMetadata(target, propertyKey, "JsonRemoveEmpty");
}
function JsonNumber(target, propertyKey) {
    initAnnotationMetadata(target, propertyKey);
    addAnnotationMetadata(target, propertyKey, "JsonNumber");
}
//# sourceMappingURL=Decorators.js.map