"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_test_1 = require("node:test");
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const database_1 = require("@spacebar/database");
const Config_1 = require("./Config");
const Token_1 = require("./Token");
let keys;
let user;
let session;
let clock;
let updates;
(0, node_test_1.beforeEach)(() => {
    keys = node_crypto_1.default.generateKeyPairSync("ec", { namedCurve: "secp521r1" });
    clock = Date.now();
    user = Object.assign(new database_1.User(), {
        id: "100000000000000001",
        rights: "1",
        data: { valid_tokens_since: new Date(0) },
        disabled: false,
        deleted: false,
    });
    session = Object.assign(new database_1.Session(), {
        session_id: "TESTDEVICE",
        user_id: user.id,
        last_seen: new Date(clock),
        last_seen_ip: "127.0.0.1",
    });
    updates = [];
    node_test_1.mock.getter(Token_1.JwtKeypairManager, "keypair", () => ({ ...keys, fingerprint: "test" }));
    node_test_1.mock.method(Config_1.Config, "get", () => ({ security: { jwtSecret: null } }));
    node_test_1.mock.method(database_1.User, "findOne", async () => user);
    node_test_1.mock.method(database_1.Session, "findOne", async () => session);
    node_test_1.mock.method(database_1.InstanceBan, "hasInstanceBans", async () => false);
    node_test_1.mock.method(console, "error", () => undefined);
    node_test_1.mock.method(Date, "now", () => clock);
    const builder = {
        update: () => builder,
        set: (fields) => {
            updates.push(fields);
            return builder;
        },
        where: () => builder,
        andWhere: () => builder,
        execute: async () => ({ affected: 1 }),
    };
    node_test_1.mock.method(database_1.Session, "createQueryBuilder", () => builder);
});
(0, node_test_1.afterEach)(() => node_test_1.mock.restoreAll());
function token(extra = {}, compact = false) {
    const payload = { id: user.id, did: "TESTDEVICE", iat: Math.floor(clock / 1000), ...extra };
    if (compact) {
        const secret = node_crypto_1.default
            .createHash("sha256")
            .update("compact-token")
            .update(keys.privateKey.export({ format: "pem", type: "sec1" }))
            .digest();
        return jsonwebtoken_1.default.sign(payload, secret, {
            algorithm: "HS256",
            header: { alg: "HS256", kid: "c", typ: undefined },
        });
    }
    return jsonwebtoken_1.default.sign(payload, keys.privateKey, { algorithm: "ES512" });
}
(0, node_test_1.test)("compact signature cache hits while rights and revocation are re-read", async () => {
    const value = token({}, true);
    const verify = node_test_1.mock.method(jsonwebtoken_1.default, "verify");
    await (0, Token_1.checkToken)(value);
    user.rights = "128";
    strict_1.default.equal((await (0, Token_1.checkToken)(value)).user.rights, "128");
    strict_1.default.equal(verify.mock.callCount(), 1);
    session = null;
    await strict_1.default.rejects((0, Token_1.checkToken)(value));
    strict_1.default.equal(verify.mock.callCount(), 1);
});
(0, node_test_1.test)("cached signatures still reject tokens at expiry", async () => {
    const exp = Math.floor(clock / 1000) + 10;
    const value = token({ exp });
    await (0, Token_1.checkToken)(value);
    clock = exp * 1000;
    await strict_1.default.rejects((0, Token_1.checkToken)(value));
});
(0, node_test_1.test)("cache rechecks not-before after a clock rollback", async () => {
    const nbf = Math.floor(clock / 1000);
    const value = token({ nbf });
    await (0, Token_1.checkToken)(value);
    clock = (nbf - 1) * 1000;
    await strict_1.default.rejects((0, Token_1.checkToken)(value));
});
(0, node_test_1.test)("compact key rotation invalidates cached signatures", async () => {
    const value = token({}, true);
    await (0, Token_1.checkToken)(value);
    keys = node_crypto_1.default.generateKeyPairSync("ec", { namedCurve: "secp521r1" });
    await strict_1.default.rejects((0, Token_1.checkToken)(value));
    await (0, Token_1.checkToken)(token({}, true));
});
(0, node_test_1.test)("database errors reject authentication instead of leaving its promise pending", async () => {
    const error = new Error("Database unavailable");
    node_test_1.mock.method(database_1.User, "findOne", async () => {
        throw error;
    });
    await strict_1.default.rejects((0, Token_1.checkToken)(token()), error);
});
(0, node_test_1.test)("device activity uses a partial update and never requests external geolocation", async () => {
    session.last_seen = new Date(0);
    node_test_1.mock.method(session, "save", async () => strict_1.default.fail("auth must not save a stale session entity"));
    node_test_1.mock.method(session, "updateIpInfo", async () => strict_1.default.fail("auth must not depend on a third-party request"));
    await (0, Token_1.checkToken)(token(), { ipAddress: "192.0.2.1" });
    strict_1.default.equal(updates.length, 1);
    strict_1.default.deepEqual(Object.keys(updates[0]).sort(), ["last_seen", "last_seen_ip"]);
});
(0, node_test_1.test)("disabled accounts reject a previously cached signature immediately", async () => {
    const value = token();
    await (0, Token_1.checkToken)(value);
    user.disabled = true;
    await strict_1.default.rejects((0, Token_1.checkToken)(value));
});
//# sourceMappingURL=Token.test.js.map