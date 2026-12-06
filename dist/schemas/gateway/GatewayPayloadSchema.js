"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayloadSchema = void 0;
// TODO: should this even be in schemas?
const check_1 = require("lambert-server/check");
exports.PayloadSchema = {
    op: Number,
    $d: new check_1.Tuple(Object, Number), // or number for heartbeat sequence
    $s: Number,
    $t: String,
};
//# sourceMappingURL=GatewayPayloadSchema.js.map