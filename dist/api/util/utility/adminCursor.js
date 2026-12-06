"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeCursor = exports.MAX_LIST_OFFSET = exports.likePattern = void 0;
exports.snowflakeCursor = snowflakeCursor;
exports.cursorLimit = cursorLimit;
exports.searchText = searchText;
exports.listOffset = listOffset;
exports.decodeCursor = decodeCursor;
exports.keysetClause = keysetClause;
exports.cursorPage = cursorPage;
const HTTPError_1 = require("lambert-server/HTTPError");
const SNOWFLAKE = /^\d{1,20}$/;
const MAX_SNOWFLAKE = 9223372036854775807n;
const single = (value, name) => {
    if (value === undefined)
        return undefined;
    if (typeof value !== "string")
        throw new HTTPError_1.HTTPError(`${name} must be supplied once as a string`, 400);
    return value;
};
function snowflakeCursor(value, name) {
    const text = single(value, name);
    if (text === undefined || text === "")
        return undefined;
    if (!SNOWFLAKE.test(text) || BigInt(text) > MAX_SNOWFLAKE)
        throw new HTTPError_1.HTTPError(`${name} must be an ID`, 400);
    return text;
}
function cursorLimit(value, fallback, max) {
    const text = single(value, "limit");
    if (text === undefined)
        return fallback;
    if (!/^\d{1,4}$/.test(text) || Number(text) < 1 || Number(text) > max)
        throw new HTTPError_1.HTTPError(`limit must be between 1 and ${max}`, 400);
    return Number(text);
}
function searchText(value, max = 100) {
    const text = (single(value, "q") ?? "").trim();
    if (text.length > max)
        throw new HTTPError_1.HTTPError(`q must be no longer than ${max} characters`, 400);
    return text;
}
const likePattern = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;
exports.likePattern = likePattern;
exports.MAX_LIST_OFFSET = 10000;
function listOffset(value) {
    const text = single(value, "offset");
    if (text === undefined)
        return 0;
    if (!/^\d{1,9}$/.test(text))
        throw new HTTPError_1.HTTPError("offset must be a non-negative integer", 400);
    if (Number(text) > exports.MAX_LIST_OFFSET)
        throw new HTTPError_1.HTTPError(`offset can't pass ${exports.MAX_LIST_OFFSET}. Page further with the next value of each page as after`, 400);
    return Number(text);
}
const encodeCursor = (values) => Buffer.from(JSON.stringify(values)).toString("base64url");
exports.encodeCursor = encodeCursor;
function decodeCursor(value, length) {
    const text = single(value, "after");
    if (text === undefined || text === "")
        return undefined;
    const fail = () => new HTTPError_1.HTTPError("after must be the next value of a previous page", 400);
    if (text.length > 512 || !/^[A-Za-z0-9_-]+$/.test(text))
        throw fail();
    let values;
    try {
        values = JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
    }
    catch {
        throw fail();
    }
    if (!Array.isArray(values) || values.length !== length || values.some((entry) => typeof entry !== "string" && typeof entry !== "number"))
        throw fail();
    return values;
}
function keysetClause(order, values) {
    const params = {};
    const build = (index) => {
        const [column, direction] = order[index];
        const name = `keyset${index}`;
        params[name] = values[index];
        const compare = `${column} ${direction === "DESC" ? "<" : ">"} :${name}`;
        return index === order.length - 1 ? compare : `(${compare} OR (${column} = :${name} AND ${build(index + 1)}))`;
    };
    return { sql: build(0), params };
}
function cursorPage(rows, limit, key) {
    const more = rows.length > limit;
    const page = more ? rows.slice(0, limit) : rows;
    return { page, next: more && page.length ? key(page[page.length - 1]) : null };
}
//# sourceMappingURL=adminCursor.js.map