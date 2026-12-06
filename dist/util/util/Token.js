"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtKeypairManager = exports.federationRelaySecret = exports.isOAuth2AccessToken = exports.hashOAuth2Token = exports.isSignInBlocked = exports.checkToken = exports.CurrentTokenFormatVersion = void 0;
exports.checkOAuth2Token = checkOAuth2Token;
exports.generateFederationToken = generateFederationToken;
exports.generateCompactToken = generateCompactToken;
exports.generateToken = generateToken;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_fs_1 = require("node:fs");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const Config_1 = require("./Config");
const util_1 = require("@spacebar/util");
const node_timers_1 = require("node:timers");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const StaffRoles_1 = require("./StaffRoles");
/// Change history:
/// 1 - Initial version with HS256
/// 2 - Switched to ES512
/// 3 - Add version, device id to token payload
exports.CurrentTokenFormatVersion = 3;
function logAuth(text) {
    if (process.env.LOG_AUTH !== "true")
        return;
    console.log(`[AUTH] ${text}`);
}
function rejectAndLog(rejectFunction, httpCode, reason) {
    console.error(reason);
    rejectFunction(new HTTPError_1.HTTPError(reason, httpCode ?? 400));
}
const VERIFIED_TOKEN_CACHE_SIZE = 10000;
const verifiedTokens = new Map();
const checkToken = (token, opts) => new Promise((resolve, reject) => {
    token = token.replace("Bot ", ""); // there is no bot distinction in sb
    token = token.replace("Bearer ", ""); // allow bearer tokens
    let legacyVersion;
    const validateUser = async (err, out) => {
        const decoded = out;
        if (!err && (typeof decoded?.id !== "string" || decoded.typ !== undefined))
            err = new jsonwebtoken_1.default.JsonWebTokenError("not a user token");
        if (err || !decoded) {
            logAuth("validateUser rejected: " + err);
            return rejectAndLog(reject, 401, `Invalid Token: ${err}`);
        }
        // eslint-disable-next-line prefer-const
        const [user, session, banned] = await Promise.all([
            database_1.User.findOne({
                where: { id: decoded.id },
                select: util_1.OrmUtils.keysToObject([
                    ...(opts?.select || []),
                    "id",
                    "bot",
                    "disabled",
                    "deleted",
                    "account_standing",
                    "suspended_until",
                    "join_status",
                    "rights",
                    "data",
                    "flags",
                    "verified",
                    "mfa_enabled",
                    "federated_instance",
                    "created_at",
                ]), // TODO: clean up
                relations: !opts?.relations ? undefined : util_1.OrmUtils.keysToObject(opts.relations), // TODO: clean up
            }),
            decoded.did ? database_1.Session.findOne({ where: { session_id: decoded.did, user_id: decoded.id } }) : undefined,
            database_1.InstanceBan.hasInstanceBans({
                userId: decoded.id,
                ipAddress: opts?.ipAddress,
                fingerprint: opts?.fingerprint,
            }),
        ]);
        if (!user) {
            logAuth("validateUser rejected: User not found");
            return rejectAndLog(reject, 401, "User not found");
        }
        if (!!user.federated_instance !== (!!opts?.federationRelay && decoded.fed === 1)) {
            logAuth("validateUser rejected: federation relay tokens only work for shadow users through the relay");
            return rejectAndLog(reject, 401, "Invalid Token");
        }
        if (decoded.did && !session) {
            logAuth("validateUser rejected: Session revoked");
            return rejectAndLog(reject, 401, "Invalid Token");
        }
        // we need to round it to seconds as it saved as seconds in jwt iat and valid_tokens_since is stored in milliseconds
        if (decoded.iat < Math.floor(new Date(user.data.valid_tokens_since).getTime() / 1000)) {
            logAuth("validateUser rejected: Token not yet valid");
            return rejectAndLog(reject, 401, "Invalid Token");
        }
        if ((0, exports.isSignInBlocked)(user)) {
            logAuth("validateUser rejected: User disabled");
            return rejectAndLog(reject, 401, "User disabled");
        }
        if (user.deleted) {
            logAuth("validateUser rejected: User deleted");
            return rejectAndLog(reject, 401, "User not found");
        }
        const banReasons = banned ? await database_1.InstanceBan.findInstanceBans({ ...(await banLookup(user, opts)), propagateBan: opts?.propagateBans ?? true }) : [];
        if (banReasons.length > 0) {
            logAuth("validateUser rejected: User banned for reasons: " + banReasons.join(", "));
            return rejectAndLog(reject, 418, "Invalid Token");
        }
        const now = new Date();
        if (session && (session.last_seen?.getTime() ?? 0) <= now.getTime() - 15_000) {
            const activity = {
                last_seen: now,
                ...(opts?.ipAddress ? { last_seen_ip: opts.ipAddress } : {}),
            };
            await database_1.Session.createQueryBuilder()
                .update(database_1.Session)
                .set(activity)
                .where("session_id = :sessionId AND user_id = :userId", {
                sessionId: session.session_id,
                userId: user.id,
            })
                .andWhere("(last_seen IS NULL OR last_seen <= :cutoff)", {
                cutoff: new Date(now.getTime() - 15_000),
            })
                .execute();
            Object.assign(session, activity);
        }
        const result = {
            decoded,
            session: session ?? undefined,
            user,
            // v1 can be told apart, v2 cant outside of missing device id and version
            tokenVersion: decoded.ver ?? legacyVersion ?? 2,
        };
        if (process.env.LOG_TOKEN_VERSION)
            console.log("User", user.id, "logged in with token version", result.tokenVersion);
        logAuth("validateUser success for user " + user.id);
        return resolve(result);
    };
    const dec = (() => {
        try {
            return jsonwebtoken_1.default.decode(token, { complete: true });
        }
        catch {
            return null;
        }
    })();
    if (!dec)
        return void rejectAndLog(reject, 401, "Failed to decode token");
    logAuth("Decoded token header using " + dec.header.alg);
    let key;
    if (dec.header.alg == "HS256" && dec.header.kid === "c")
        key = compactTokenSecret();
    else if (dec.header.alg == "HS256" && Config_1.Config.get().security.jwtSecret !== null) {
        legacyVersion = 1;
        key = Config_1.Config.get().security.jwtSecret;
    }
    else if (dec.header.alg == "ES512")
        key = JwtKeypairManager.keypair.publicKey;
    else
        return void rejectAndLog(reject, 401, "Unsupported token algorithm: " + dec.header.alg);
    const verified = verifiedTokens.get(token);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (verified?.key === key &&
        (verified.decoded.exp === undefined || nowSeconds < verified.decoded.exp) &&
        (verified.decoded.nbf === undefined || nowSeconds >= verified.decoded.nbf))
        return void validateUser(null, verified.decoded).catch(reject);
    verifiedTokens.delete(token);
    jsonwebtoken_1.default.verify(token, key, { algorithms: [dec.header.alg] }, (err, out) => {
        if (!err && out && typeof out === "object") {
            if (verifiedTokens.size >= VERIFIED_TOKEN_CACHE_SIZE)
                verifiedTokens.delete(verifiedTokens.keys().next().value);
            verifiedTokens.set(token, { key, decoded: out });
        }
        void validateUser(err, out).catch(reject);
    });
});
exports.checkToken = checkToken;
const isSignInBlocked = (user) => !!user.disabled ||
    user.account_standing === schemas_1.AccountStandingState.SUSPENDED ||
    (!!user.suspended_until && new Date(user.suspended_until).getTime() > Date.now()) ||
    user.join_status === "pending" ||
    user.join_status === "rejected";
exports.isSignInBlocked = isSignInBlocked;
const hashOAuth2Token = (token) => node_crypto_1.default.createHash("sha256").update(token).digest("base64url");
exports.hashOAuth2Token = hashOAuth2Token;
const isOAuth2AccessToken = (authorization) => /^Bearer [A-Za-z0-9_-]{20,}$/.test(authorization);
exports.isOAuth2AccessToken = isOAuth2AccessToken;
async function banLookup(user, opts) {
    if (opts?.federationRelay || user.federated_instance || (0, StaffRoles_1.isStaffAccount)(user, await (0, StaffRoles_1.loadStaffRoles)()))
        return { userId: user.id };
    return { userId: user.id, ipAddress: opts?.ipAddress, fingerprint: opts?.fingerprint };
}
async function checkOAuth2Token(authorization, opts) {
    const token = await database_1.OAuth2Token.findOne({
        where: {
            access_token_hash: (0, exports.hashOAuth2Token)(authorization.slice("Bearer ".length)),
            expires_at: (0, typeorm_1.MoreThan)(new Date()),
        },
        relations: { user: true },
    });
    const user = token?.user;
    const standing = user && (await database_1.User.findOne({ where: { id: user.id }, select: { id: true, suspended_until: true, join_status: true } }));
    if (!token || !user || !standing || user.deleted || (0, exports.isSignInBlocked)({ ...standing, disabled: user.disabled, account_standing: user.account_standing }))
        throw new HTTPError_1.HTTPError("Invalid Token", 401);
    if (await database_1.InstanceBan.hasInstanceBans({
        userId: user.id,
        ipAddress: opts?.ipAddress,
        fingerprint: opts?.fingerprint,
    })) {
        const banReasons = await database_1.InstanceBan.findInstanceBans({ ...(await banLookup(user, opts)), propagateBan: opts?.propagateBans ?? true });
        if (banReasons.length > 0)
            throw new HTTPError_1.HTTPError("Invalid Token", 418);
    }
    return {
        user,
        tokenVersion: exports.CurrentTokenFormatVersion,
        decoded: {
            id: user.id,
            iat: Math.floor(token.created_at.getTime() / 1000),
            scopes: token.scopes,
        },
        oauth2: {
            token_id: token.id,
            application_id: token.application_id,
            scopes: token.scopes,
            expires_at: token.expires_at,
        },
    };
}
let compactSecretKeypair;
let compactSecret;
const compactTokenSecret = () => {
    const privateKey = JwtKeypairManager.keypair.privateKey;
    if (compactSecretKeypair !== privateKey) {
        compactSecret = node_crypto_1.default
            .createHash("sha256")
            .update("compact-token")
            .update(privateKey.export({ format: "pem", type: "sec1" }))
            .digest();
        compactSecretKeypair = privateKey;
    }
    return compactSecret;
};
let relaySecretKeypair;
let relaySecret;
const federationRelaySecret = () => {
    const privateKey = JwtKeypairManager.keypair.privateKey;
    if (relaySecretKeypair !== privateKey) {
        relaySecret = node_crypto_1.default
            .createHash("sha256")
            .update("federation-relay")
            .update(privateKey.export({ format: "pem", type: "sec1" }))
            .digest("base64url");
        relaySecretKeypair = privateKey;
    }
    return relaySecret;
};
exports.federationRelaySecret = federationRelaySecret;
const federationTokens = new Map();
function generateFederationToken(id) {
    const cached = federationTokens.get(id);
    if (cached && cached.until > Date.now())
        return cached.token;
    const iat = Math.floor(Date.now() / 1000);
    const token = jsonwebtoken_1.default.sign({ id, iat, exp: iat + 300, ver: exports.CurrentTokenFormatVersion, fed: 1 }, JwtKeypairManager.keypair.privateKey, { algorithm: "ES512" });
    if (federationTokens.size > 5000)
        federationTokens.clear();
    federationTokens.set(id, { token, until: Date.now() + 240_000 });
    return token;
}
async function assertNotSuspended(id) {
    const user = await database_1.User.findOneOrFail({
        where: { id },
        select: { id: true, account_standing: true },
    });
    if (user.account_standing === schemas_1.AccountStandingState.SUSPENDED)
        throw new HTTPError_1.HTTPError("Account suspended", 403);
}
async function generateCompactToken(id) {
    await assertNotSuspended(id);
    const session = database_1.Session.create({
        session_id: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 10),
        user_id: id,
        is_admin_session: false,
        client_status: {},
        status: "offline",
        client_info: {},
        last_seen: new Date(),
    });
    await session.save();
    return jsonwebtoken_1.default.sign({
        id,
        iat: Math.floor(Date.now() / 1000),
        ver: exports.CurrentTokenFormatVersion,
        did: session.session_id,
    }, compactTokenSecret(), {
        algorithm: "HS256",
        header: { alg: "HS256", kid: "c", typ: undefined },
    });
}
async function generateToken(id, isAdminSession = false, scopes = undefined, existingSession) {
    await assertNotSuspended(id);
    const iat = Math.floor(Date.now() / 1000);
    const keyPair = JwtKeypairManager.keypair;
    const session = existingSession ??
        (await (async () => {
            let created;
            do {
                created = database_1.Session.create({
                    session_id: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 10),
                    user_id: id,
                    is_admin_session: isAdminSession,
                    client_status: {},
                    status: "offline",
                    client_info: {},
                    last_seen: new Date(),
                });
            } while (await database_1.Session.findOne({ where: { session_id: created.session_id } }));
            return created.save();
        })());
    return new Promise((res, rej) => {
        const payload = {
            id,
            iat,
            kid: keyPair.fingerprint,
            ver: exports.CurrentTokenFormatVersion,
            did: session.session_id,
            scopes,
        };
        jsonwebtoken_1.default.sign(payload, keyPair.privateKey, {
            algorithm: "ES512",
        }, (err, token) => {
            if (err)
                return rej(err);
            return res(token);
        });
    });
}
class JwtKeypairManager {
    static initialization;
    static checking;
    static closing;
    static stopping = false;
    static filesystemCheckInterval;
    static #keypair;
    static get keypair() {
        if (!this.#keypair)
            throw new Error("JwtKeypairManager#keypair.get called before being initialized.");
        return this.#keypair;
    }
    static init() {
        if (this.#keypair)
            return Promise.resolve();
        if (this.initialization)
            return this.initialization;
        this.initialization = this.initialize().finally(() => {
            this.initialization = undefined;
        });
        return this.initialization;
    }
    static async initialize() {
        try {
            let privateKey;
            let publicKey;
            const { JWT_PRIVATE_KEY, JWT_PUBLIC_KEY } = process.env;
            const fromEnvironment = !!(JWT_PRIVATE_KEY && JWT_PUBLIC_KEY);
            if (JWT_PRIVATE_KEY && JWT_PUBLIC_KEY) {
                privateKey = node_crypto_1.default.createPrivateKey(JWT_PRIVATE_KEY);
                publicKey = node_crypto_1.default.createPublicKey(JWT_PUBLIC_KEY);
            }
            else if ((0, node_fs_1.existsSync)("jwt.key") && (0, node_fs_1.existsSync)("jwt.key.pub")) {
                const [loadedPrivateKey, loadedPublicKey] = await Promise.all([promises_1.default.readFile("jwt.key"), promises_1.default.readFile("jwt.key.pub")]);
                privateKey = node_crypto_1.default.createPrivateKey(loadedPrivateKey);
                publicKey = node_crypto_1.default.createPublicKey(loadedPublicKey);
            }
            else {
                console.log("[JWT] Generating new keypair:", node_path_1.default.resolve("jwt.key"), "- PWD:", process.cwd());
                const res = node_crypto_1.default.generateKeyPairSync("ec", {
                    namedCurve: "secp521r1",
                });
                privateKey = res.privateKey;
                publicKey = res.publicKey;
                await this.writeKeypair({ privateKey, publicKey });
            }
            const fingerprint = node_crypto_1.default
                .createHash("sha256")
                .update(publicKey.export({ format: "pem", type: "spki" }))
                .digest("hex");
            this.#keypair = new JwtKeypair(privateKey, publicKey, fingerprint);
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("shutdownRequested", () => this.stopAdmission());
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", () => this.close());
            if (!fromEnvironment && !ProcessLifecycle_1.ProcessLifecycle.shutdownRequested && !this.stopping)
                this.filesystemCheckInterval = (0, node_timers_1.setInterval)(() => this.runDeletionCheck(), 60_000).unref();
        }
        catch (e) {
            console.error(`[JwtKeypairManager] Initialization failed:`, e);
            throw e;
        }
    }
    static stopAdmission() {
        this.stopping = true;
        if (this.filesystemCheckInterval) {
            (0, node_timers_1.clearInterval)(this.filesystemCheckInterval);
            this.filesystemCheckInterval = undefined;
        }
    }
    static close() {
        if (this.closing)
            return this.closing;
        this.stopAdmission();
        this.closing = this.checking ?? this.startCheck();
        return this.closing;
    }
    static runDeletionCheck() {
        if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return Promise.resolve();
        return this.checking ?? this.startCheck();
    }
    static startCheck() {
        const work = this.restoreMissingKeys().finally(() => {
            this.checking = undefined;
        });
        this.checking = work;
        return work;
    }
    static async writeKeypair(keys) {
        const writes = await Promise.allSettled([
            promises_1.default.writeFile("jwt.key", keys.privateKey.export({ format: "pem", type: "sec1" })),
            promises_1.default.writeFile("jwt.key.pub", keys.publicKey.export({ format: "pem", type: "spki" })),
        ]);
        const failure = writes.find((write) => write.status === "rejected");
        if (failure?.status === "rejected")
            throw failure.reason;
    }
    static async restoreMissingKeys() {
        try {
            if (!(0, node_fs_1.existsSync)("jwt.key") || !(0, node_fs_1.existsSync)("jwt.key.pub")) {
                console.log("[JWT] Keypair files disappeared... Saving them again.");
                await this.writeKeypair(this.keypair);
            }
        }
        catch (e) {
            console.error("[JwtKeypairManager] Failed to check if keypair was accidentally deleted:", e);
        }
    }
}
exports.JwtKeypairManager = JwtKeypairManager;
class JwtKeypair {
    privateKey;
    publicKey;
    fingerprint;
    constructor(privateKey, publicKey, fingerprint) {
        this.privateKey = privateKey;
        this.publicKey = publicKey;
        this.fingerprint = fingerprint;
    }
}
//# sourceMappingURL=Token.js.map