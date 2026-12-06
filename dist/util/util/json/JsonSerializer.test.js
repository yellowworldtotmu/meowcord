"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const JsonSerializer_1 = require("./JsonSerializer");
const node_test_1 = require("node:test");
const node_assert_1 = require("node:assert");
(0, node_test_1.describe)("JsonSerializer", () => {
    (0, node_test_1.it)("should serialize synchronously", () => {
        const obj = { a: 1, b: "test" };
        const result = JsonSerializer_1.JsonSerializer.Serialize(obj);
        node_assert_1.strict.equal(result, '{"a":1,"b":"test"}');
    });
    (0, node_test_1.it)("should deserialize synchronously", () => {
        const json = '{"a":1,"b":"test"}';
        const result = JsonSerializer_1.JsonSerializer.Deserialize(json);
        node_assert_1.strict.deepEqual(result, { a: 1, b: "test" });
    });
    (0, node_test_1.it)("should serialize asynchronously", async () => {
        const obj = { a: 1, b: "test" };
        const result = await JsonSerializer_1.JsonSerializer.SerializeAsync(obj);
        node_assert_1.strict.equal(result, '{"a":1,"b":"test"}');
    });
    (0, node_test_1.it)("should deserialize asynchronously", async () => {
        const json = '{"a":1,"b":"test"}';
        const result = await JsonSerializer_1.JsonSerializer.DeserializeAsync(json);
        node_assert_1.strict.deepEqual(result, { a: 1, b: "test" });
    });
    const nestedArray = (length, width, depth) => {
        const build = (level) => (level === 0 ? {} : Object.fromEntries(Array.from({ length: width }, (_, i) => [`key${i}`, build(level - 1)])));
        return JSON.stringify(Array.from({ length }, () => build(depth)));
    };
    (0, node_test_1.it)("should deserialize a large document", async () => {
        const obj = await JsonSerializer_1.JsonSerializer.DeserializeAsync(nestedArray(100, 10, 5));
        node_assert_1.strict.equal(obj.length, 100);
    });
    (0, node_test_1.it)("should deserialize in parallel", async () => {
        const json = nestedArray(50, 5, 5);
        const results = await Promise.all(Array.from({ length: 64 }, () => JsonSerializer_1.JsonSerializer.DeserializeAsync(json)));
        for (const obj of results)
            node_assert_1.strict.equal(obj.length, 50);
    });
});
//# sourceMappingURL=JsonSerializer.test.js.map