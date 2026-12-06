"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.restrictionError = void 0;
const restrictionError = (status, body) => Object.assign(new Error(body.message), { name: "ResponseError", status, body });
exports.restrictionError = restrictionError;
//# sourceMappingURL=RestrictionError.js.map