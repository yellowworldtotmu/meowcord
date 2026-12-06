"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAjv = getAjv;
exports.usePrecompiledSchemas = usePrecompiledSchemas;
exports.validateSchema = validateSchema;
const tslib_1 = require("tslib");
const ajv_1 = tslib_1.__importDefault(require("ajv"));
const ajv_formats_1 = tslib_1.__importDefault(require("ajv-formats"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const SchemaPath = node_path_1.default.join(__dirname, "..", "..", "assets", "schemas.json");
// const schemas2 = {...schemas, definitions: {...schemas, }};
// console.log(schemas);
// for (const schemaName in schemas) {
// 	const schema = schemas[schemaName];
// 	if ("x-sb-defs" in schema) {
// 		console.log("[Validator] Adding definitions for schema", schemaName, ":", schema["x-sb-defs"]);
// 		for (const defKey of schema["x-sb-defs"]) {
// 			console.log(" - ", defKey, typeof schemas[defKey] === "object");
// 			schema.definitions = schema.definitions || {};
// 			if (schemas[defKey]) schema.definitions[defKey] = schemas[defKey];
// 			else console.warn("[Validator] Definition", defKey, "not found for schema", schemaName);
// 		}
// 	}
// }
let compiled;
function getAjv() {
    if (compiled)
        return compiled;
    const schemas = JSON.parse(node_fs_1.default.readFileSync(SchemaPath, { encoding: "utf8" }).replaceAll("#/definitions/", ""));
    console.log("[Validation] Initializing Ajv with", Object.entries(schemas).length, "schemas...");
    const ajv = new ajv_1.default({
        allErrors: true,
        parseDate: true,
        allowDate: true,
        // schemas: schemas,
        coerceTypes: true,
        messages: true,
        strict: true,
        strictRequired: true,
        allowUnionTypes: true,
    });
    (0, ajv_formats_1.default)(ajv);
    Object.entries(schemas).forEach((s) => ajv.addSchema(s[1], s[0]));
    compiled = ajv;
    return ajv;
}
function usePrecompiledSchemas(validators) {
    const precompiled = {
        errors: null,
        getSchema: (name) => validators[name],
        validate(name, data) {
            const validate = validators[name];
            if (!validate)
                throw new Error(`no schema with key or ref "${name}"`);
            const valid = validate(data);
            precompiled.errors = validate.errors;
            return valid;
        },
    };
    compiled = precompiled;
}
function validateSchema(schema, data) {
    const ajv = getAjv();
    const valid = ajv.validate(schema, data);
    if (!valid) {
        console.log("[Validator] Validation error in ", schema);
        throw ajv.errors;
    }
    return data;
}
//# sourceMappingURL=Validator.js.map