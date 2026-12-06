"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_test_1 = require("node:test");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const OrmUtils_1 = require("./OrmUtils");
(0, node_test_1.describe)("OrmUtils", () => {
    (0, node_test_1.test)("should be able convert string keys to boolean object", () => {
        const keys = ["member", "member.user", "member.guild.meow", "member.guild", "guild.name"];
        const expected = {
            member: {
                user: true,
                guild: {
                    meow: true,
                },
            },
            guild: {
                name: true,
            },
        };
        const result = OrmUtils_1.OrmUtils.keysToObject(keys);
        strict_1.default.deepStrictEqual(result, expected);
    });
});
//# sourceMappingURL=OrmUtils.test.js.map