"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertMirrorGuildEditable = exports.assertShadowUserEditable = exports.shadowUserRefusal = exports.originClause = exports.parseOrigin = exports.ACCOUNT_ORIGINS = exports.SHADOW_USER_LOCAL_FIELDS = void 0;
const HTTPError_1 = require("lambert-server/HTTPError");
exports.SHADOW_USER_LOCAL_FIELDS = ["disabled", "suspended_until"];
exports.ACCOUNT_ORIGINS = ["local", "remote", "all"];
const parseOrigin = (value) => {
    if (value === undefined)
        return "local";
    if (typeof value !== "string" || !exports.ACCOUNT_ORIGINS.includes(value))
        throw new HTTPError_1.HTTPError("origin must be local, remote or all", 400);
    return value;
};
exports.parseOrigin = parseOrigin;
const originClause = (alias, origin) => origin === "local" ? `${alias}.federated_instance IS NULL` : origin === "remote" ? `${alias}.federated_instance IS NOT NULL` : null;
exports.originClause = originClause;
const shadowUserRefusal = (instance, fields) => new HTTPError_1.HTTPError(`This account's home is ${instance}, which owns its profile and account, so this instance can't change ${fields.join(", ")}. Here you can disable or suspend it, delete this instance's copy, or block it or ${instance} on the Federation page.`, 400);
exports.shadowUserRefusal = shadowUserRefusal;
const assertShadowUserEditable = (user, fields, allowed = []) => {
    if (!user.federated_instance)
        return;
    const owned = fields.filter((field) => !allowed.includes(field));
    if (owned.length)
        throw (0, exports.shadowUserRefusal)(user.federated_instance, owned);
};
exports.assertShadowUserEditable = assertShadowUserEditable;
const assertMirrorGuildEditable = (guild) => {
    if (!guild?.federated_instance)
        return;
    throw new HTTPError_1.HTTPError(`This server is hosted on ${guild.federated_instance}, which owns its settings, channels and roles, so this instance can't change them. Here you can delete this instance's copy, or block the server or ${guild.federated_instance} on the Federation page.`, 400);
};
exports.assertMirrorGuildEditable = assertMirrorGuildEditable;
//# sourceMappingURL=federatedAdmin.js.map