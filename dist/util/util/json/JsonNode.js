"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonNode = exports.JsonTokenType = void 0;
/// <summary>Defines the various JSON tokens that make up a JSON text.</summary>
var JsonTokenType;
(function (JsonTokenType) {
    /// <summary>There is no value (as distinct from <see cref="F:System.Text.Json.JsonTokenType.Null" />). This is the default token type if no data has been read by the <see cref="T:System.Text.Json.Utf8JsonReader" />.</summary>
    JsonTokenType[JsonTokenType["None"] = 0] = "None";
    /// <summary>The token type is the start of a JSON object.</summary>
    JsonTokenType[JsonTokenType["StartObject"] = 1] = "StartObject";
    /// <summary>The token type is the end of a JSON object.</summary>
    JsonTokenType[JsonTokenType["EndObject"] = 2] = "EndObject";
    /// <summary>The token type is the start of a JSON array.</summary>
    JsonTokenType[JsonTokenType["StartArray"] = 3] = "StartArray";
    /// <summary>The token type is the end of a JSON array.</summary>
    JsonTokenType[JsonTokenType["EndArray"] = 4] = "EndArray";
    /// <summary>The token type is a JSON property name.</summary>
    JsonTokenType[JsonTokenType["PropertyName"] = 5] = "PropertyName";
    /// <summary>The token type is a comment string.</summary>
    JsonTokenType[JsonTokenType["Comment"] = 6] = "Comment";
    /// <summary>The token type is a JSON string.</summary>
    JsonTokenType[JsonTokenType["String"] = 7] = "String";
    /// <summary>The token type is a JSON number.</summary>
    JsonTokenType[JsonTokenType["Number"] = 8] = "Number";
    /// <summary>The token type is the JSON literal true.</summary>
    JsonTokenType[JsonTokenType["True"] = 9] = "True";
    /// <summary>The token type is the JSON literal false.</summary>
    JsonTokenType[JsonTokenType["False"] = 10] = "False";
    /// <summary>The token type is the JSON literal null.</summary>
    JsonTokenType[JsonTokenType["Null"] = 11] = "Null";
})(JsonTokenType || (exports.JsonTokenType = JsonTokenType = {}));
class JsonNode {
    type = JsonTokenType.None;
}
exports.JsonNode = JsonNode;
//# sourceMappingURL=JsonNode.js.map