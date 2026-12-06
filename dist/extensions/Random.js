"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Random = void 0;
const node_crypto_1 = require("node:crypto");
const DOUBLE_SCALE = 2 ** 48;
class Random {
    static nextInt(min, max) {
        if (min === undefined && max === undefined)
            return (0, node_crypto_1.randomInt)(DOUBLE_SCALE - 1);
        if (max === undefined) {
            if (min <= 0)
                throw new RangeError("min must be greater than 0");
            return (0, node_crypto_1.randomInt)(min);
        }
        if (min >= max)
            throw new RangeError("min must be less than max");
        return (0, node_crypto_1.randomInt)(min, max);
    }
    static nextDouble(min, max) {
        const unit = (0, node_crypto_1.randomInt)(DOUBLE_SCALE - 1) / DOUBLE_SCALE;
        if (min === undefined && max === undefined)
            return unit;
        if (max === undefined) {
            if (min <= 0)
                throw new RangeError("min must be greater than 0");
            return unit * min;
        }
        if (min >= max)
            throw new RangeError("min must be less than max");
        return unit * (max - min) + min;
    }
    static nextBytes(count) {
        if (count <= 0)
            throw new RangeError("count must be greater than 0");
        return new Uint8Array((0, node_crypto_1.randomBytes)(count));
    }
    static nextBytesArray(count) {
        if (count <= 0)
            throw new RangeError("count must be greater than 0");
        return [...(0, node_crypto_1.randomBytes)(count)];
    }
    static getItems(items, count) {
        if (count <= 0)
            throw new RangeError("count must be greater than 0");
        return this.shuffle(items).slice(0, count);
    }
    static shuffle(items) {
        const array = [...items];
        for (let i = array.length - 1; i > 0; i--) {
            const j = (0, node_crypto_1.randomInt)(i + 1);
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    static getString(choices, length) {
        const chars = [...choices];
        return Array.from({ length }, () => chars[(0, node_crypto_1.randomInt)(chars.length)]).join("");
    }
    static getHexString(length) {
        return this.getString("0123456789ABCDEF", length);
    }
}
exports.Random = Random;
//# sourceMappingURL=Random.js.map