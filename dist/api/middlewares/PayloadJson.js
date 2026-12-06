"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsePayloadJson = parsePayloadJson;
const util_1 = require("@spacebar/util");
const FieldCaps_1 = require("../util/handlers/FieldCaps");
function parsePayloadJson(req, _res, next) {
    const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : Object.values(req.files ?? {}).flat();
    const { body, errors } = (0, FieldCaps_1.readPayloadJson)(req.body, files);
    if (errors)
        throw (0, util_1.FieldErrors)(errors);
    req.body = body;
    next();
}
//# sourceMappingURL=PayloadJson.js.map