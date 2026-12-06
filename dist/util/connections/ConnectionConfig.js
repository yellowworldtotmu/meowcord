"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectionConfig = void 0;
/* eslint-disable @typescript-eslint/no-explicit-any */
const database_1 = require("@spacebar/database");
const imports_1 = require("../imports");
let config;
let pairs;
exports.ConnectionConfig = {
    init: async function init() {
        if (config)
            return config;
        console.log("[Connections] Loading configuration...");
        pairs = await database_1.ConnectionConfigEntity.find();
        config = pairsToConfig(pairs);
        return this.set(config);
    },
    get: function get() {
        if (!config) {
            return {};
        }
        return config;
    },
    set: function set(val) {
        if (!config || !val)
            return;
        config = imports_1.OrmUtils.mergeDeep(config, val);
        // return applyConfig(config);
        return applyConfig(val);
    },
};
function applyConfig(val) {
    async function apply(obj, key = "") {
        if (typeof obj === "object" && obj !== null && !(obj instanceof Date))
            return Promise.all(Object.keys(obj).map((k) => apply(obj[k], key ? `${key}_${k}` : k)));
        let pair = pairs.find((x) => x.key === key);
        if (!pair)
            pair = new database_1.ConnectionConfigEntity();
        pair.key = key;
        if (pair.value !== obj) {
            pair.value = obj;
            if (!pair.key || pair.key == null) {
                console.log(`[Connections] WARN: Empty config key`);
                console.log(pair);
            }
            else
                return pair.save();
        }
    }
    return apply(val);
}
function pairsToConfig(pairs) {
    const value = {};
    pairs.forEach((p) => {
        const keys = p.key.split("_");
        let obj = value;
        let prev = "";
        let prevObj = obj;
        let i = 0;
        for (const key of keys) {
            if (!isNaN(Number(key)) && !prevObj[prev]?.length)
                prevObj[prev] = obj = [];
            if (i++ === keys.length - 1)
                obj[key] = p.value;
            else if (!obj[key])
                obj[key] = {};
            prev = key;
            prevObj = obj;
            obj = obj[key];
        }
    });
    return value;
}
//# sourceMappingURL=ConnectionConfig.js.map