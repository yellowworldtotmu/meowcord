"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RelationshipType = void 0;
var RelationshipType;
(function (RelationshipType) {
    RelationshipType[RelationshipType["CREATE_OR_ACCEPT_REQUEST"] = -1] = "CREATE_OR_ACCEPT_REQUEST";
    RelationshipType[RelationshipType["NONE"] = 0] = "NONE";
    RelationshipType[RelationshipType["FRIEND"] = 1] = "FRIEND";
    RelationshipType[RelationshipType["BLOCKED"] = 2] = "BLOCKED";
    RelationshipType[RelationshipType["INCOMING_REQUEST"] = 3] = "INCOMING_REQUEST";
    RelationshipType[RelationshipType["OUTGOING_REQUEST"] = 4] = "OUTGOING_REQUEST";
    RelationshipType[RelationshipType["IMPLICIT"] = 5] = "IMPLICIT";
    // @deprecated
    RelationshipType[RelationshipType["SUGGESTION"] = 6] = "SUGGESTION";
})(RelationshipType || (exports.RelationshipType = RelationshipType = {}));
//# sourceMappingURL=RelationshipSchemas.js.map