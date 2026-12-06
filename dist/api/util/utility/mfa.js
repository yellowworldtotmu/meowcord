"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentToken = exports.passwordMismatch = exports.serializeBackupCodes = exports.FAILED_CODE_WINDOW_SECONDS = exports.FAILED_CODE_ATTEMPTS = exports.redactPhone = exports.hasSmsFlag = exports.authenticatorTypes = exports.DIRECT_CODE_WINDOW_SECONDS = exports.DIRECT_CODE_ATTEMPTS = exports.b64url = exports.signTicket = exports.MfaInvalidTicket = exports.MfaInvalidCode = exports.ResponseError = void 0;
exports.readTicket = readTicket;
exports.requestOrigin = requestOrigin;
exports.guardedMfaAttempt = guardedMfaAttempt;
exports.throttledCodeAttempt = throttledCodeAttempt;
exports.verifyTotp = verifyTotp;
exports.consumeBackupCode = consumeBackupCode;
exports.smsPhone = smsPhone;
exports.setSmsFlag = setSmsFlag;
exports.assertionOptions = assertionOptions;
exports.creationOptions = creationOptions;
exports.verifyAttestation = verifyAttestation;
exports.findCredential = findCredential;
exports.verifyAssertion = verifyAssertion;
exports.mfaChallenge = mfaChallenge;
exports.verifyMfaMethod = verifyMfaMethod;
exports.hasRecentMfa = hasRecentMfa;
exports.requireMfa = requireMfa;
exports.requireMfaIfEnabled = requireMfaIfEnabled;
exports.issueRecentMfa = issueRecentMfa;
exports.loginMfaResponse = loginMfaResponse;
exports.emitUserUpdate = emitUserUpdate;
exports.emitUserEvent = emitUserEvent;
exports.freshBackupCodes = freshBackupCodes;
exports.requireAccountPassword = requireAccountPassword;
exports.revokeSessions = revokeSessions;
exports.restartOtherSessions = restartOtherSessions;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const node_2fa_1 = require("node-2fa");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const e2ee_1 = require("./e2ee");
const phoneVerification_1 = require("./phoneVerification");
const mfaAttempt_1 = require("./mfaAttempt");
class ResponseError extends Error {
    status;
    body;
    constructor(status, body) {
        super(String(body.message ?? status));
        this.status = status;
        this.body = body;
        this.name = "ResponseError";
    }
}
exports.ResponseError = ResponseError;
const MfaInvalidCode = () => new ResponseError(400, { message: "Invalid two-factor code", code: 60008 });
exports.MfaInvalidCode = MfaInvalidCode;
const MfaInvalidTicket = () => new ResponseError(400, { message: "Invalid two-factor auth ticket", code: 60006 });
exports.MfaInvalidTicket = MfaInvalidTicket;
const signTicket = (payload, expiresIn = 300) => jsonwebtoken_1.default.sign(payload, util_1.JwtKeypairManager.keypair.privateKey, { algorithm: "ES512", expiresIn });
exports.signTicket = signTicket;
function readTicket(token, typ) {
    if (typeof token !== "string" || !token || token.length > 4096)
        return null;
    try {
        const decoded = jsonwebtoken_1.default.verify(token, util_1.JwtKeypairManager.keypair.publicKey, {
            algorithms: ["ES512"],
        });
        return decoded.typ === typ ? decoded : null;
    }
    catch {
        return null;
    }
}
const b64url = (buf) => Buffer.from(buf).toString("base64url");
exports.b64url = b64url;
function requestOrigin(req) {
    const origin = req.headers.origin;
    if (origin && origin !== "null")
        return origin;
    return `${req.protocol}://${req.get("host")}`;
}
const rpIdFor = (origin) => new URL(origin).hostname;
async function guardedMfaAttempt(ticket, verify) {
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(ticket, util_1.JwtKeypairManager.keypair.publicKey, { algorithms: ["ES512"] });
    }
    catch {
        throw (0, exports.MfaInvalidTicket)();
    }
    if (typeof decoded.exp !== "number" || decoded.exp * 1000 <= Date.now())
        throw (0, exports.MfaInvalidTicket)();
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new Error("MFA attempt storage is unavailable");
    const hash = await (0, mfaAttempt_1.reserveMfaAttempt)(database, ticket, decoded.exp * 1000);
    if (!hash)
        throw (0, exports.MfaInvalidTicket)();
    if (!(await verify()))
        return false;
    if (!(await (0, mfaAttempt_1.consumeMfaTicket)(database, hash)))
        throw (0, exports.MfaInvalidTicket)();
    return true;
}
exports.DIRECT_CODE_ATTEMPTS = 10;
exports.DIRECT_CODE_WINDOW_SECONDS = 15 * 60;
async function throttledCodeAttempt(user_id, verify) {
    const { hits } = await database_1.RateLimit.hit(`${user_id}:direct-mfa-code`, user_id, exports.DIRECT_CODE_ATTEMPTS, exports.DIRECT_CODE_WINDOW_SECONDS);
    if (hits > exports.DIRECT_CODE_ATTEMPTS)
        return false;
    return verify();
}
function verifyTotp(secret, code) {
    if (!secret || typeof code !== "string")
        return false;
    const result = (0, node_2fa_1.verifyToken)(secret, code.replace(/\s/g, ""), 1);
    return !!result && Math.abs(result.delta) <= 1;
}
async function consumeBackupCode(user_id, code) {
    if (typeof code !== "string")
        return false;
    const result = await database_1.BackupCode.createQueryBuilder()
        .update()
        .set({ consumed: true })
        .where("user_id = :user_id", { user_id })
        .andWhere("code = :code", { code: code.replace(/[\s-]/g, "").toLowerCase() })
        .andWhere("expired = :expired AND consumed = :consumed", { expired: false, consumed: false })
        .execute();
    return result.affected === 1;
}
const authenticatorTypes = (user_id) => database_1.SecurityKey.authenticatorTypes(user_id);
exports.authenticatorTypes = authenticatorTypes;
const hasSmsFlag = (flags) => (BigInt(String(flags ?? 0)) & schemas_1.UserFlags.FLAGS.MFA_SMS) === schemas_1.UserFlags.FLAGS.MFA_SMS;
exports.hasSmsFlag = hasSmsFlag;
async function smsPhone(user_id) {
    const user = await database_1.User.findOne({
        where: { id: user_id },
        select: { id: true, flags: true, phone: true, mfa_enabled: true, totp_secret: true },
    });
    if (!user?.phone || !user.mfa_enabled || !user.totp_secret || !(0, exports.hasSmsFlag)(user.flags))
        return null;
    return user.phone;
}
async function setSmsFlag(user_id, enabled) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, flags: true },
    });
    const flags = BigInt(String(user.flags ?? 0));
    const next = enabled ? flags | schemas_1.UserFlags.FLAGS.MFA_SMS : flags & ~schemas_1.UserFlags.FLAGS.MFA_SMS;
    if (next === flags)
        return false;
    await database_1.User.update({ id: user_id }, { flags: Number(next) });
    return true;
}
const redactPhone = (phone) => `+${"*".repeat(Math.max(phone.length - 5, 0))}${phone.slice(-4)}`;
exports.redactPhone = redactPhone;
function assertionOptions(origin, credentials, userVerification = "preferred", mediation) {
    const challenge = (0, exports.b64url)(node_crypto_1.default.randomBytes(32));
    const options = {
        publicKey: {
            challenge,
            timeout: 60000,
            rpId: rpIdFor(origin),
            allowCredentials: credentials.map((key) => ({
                type: "public-key",
                id: Buffer.from(key.key_id, "base64").toString("base64url"),
            })),
            userVerification,
        },
        ...(mediation ? { mediation } : {}),
    };
    return { challenge, options: JSON.stringify(options) };
}
async function creationOptions(origin, user) {
    const challenge = (0, exports.b64url)(node_crypto_1.default.randomBytes(32));
    const existing = await database_1.SecurityKey.find({ where: { user_id: user.id } });
    const options = {
        publicKey: {
            challenge,
            timeout: 60000,
            rp: { id: rpIdFor(origin), name: "Discord" },
            user: { id: (0, exports.b64url)(Buffer.from(user.id)), name: user.username, displayName: user.username },
            pubKeyCredParams: [
                { type: "public-key", alg: -7 },
                { type: "public-key", alg: -8 },
                { type: "public-key", alg: -257 },
            ],
            excludeCredentials: existing.map((key) => ({
                type: "public-key",
                id: Buffer.from(key.key_id, "base64").toString("base64url"),
            })),
            authenticatorSelection: {
                residentKey: "preferred",
                requireResidentKey: false,
                userVerification: "preferred",
            },
            attestation: "none",
        },
    };
    return { challenge, options: JSON.stringify(options) };
}
function parseCredential(credential) {
    if (typeof credential === "object" && credential)
        return credential;
    if (typeof credential !== "string" || credential.length > 16384)
        return null;
    try {
        return JSON.parse(credential);
    }
    catch {
        return null;
    }
}
function checkClientData(clientDataJSON, type, challenge, origin) {
    const raw = Buffer.from(clientDataJSON, "base64url");
    const data = JSON.parse(raw.toString("utf8"));
    if (data.type !== type || data.challenge !== challenge || data.origin !== origin)
        return null;
    return raw;
}
const USER_PRESENT = 0x01;
const USER_VERIFIED = 0x04;
function checkAuthData(authData, origin, requireUserVerification = false) {
    if (authData.length < 37)
        return false;
    const rpIdHash = node_crypto_1.default.createHash("sha256").update(rpIdFor(origin)).digest();
    if (!rpIdHash.equals(authData.subarray(0, 32)))
        return false;
    const required = requireUserVerification ? USER_PRESENT | USER_VERIFIED : USER_PRESENT;
    return (authData[32] & required) === required;
}
function verifyAttestation(credential, challenge, origin) {
    const cred = parseCredential(credential);
    const response = cred?.response;
    if (!cred?.rawId || !response?.clientDataJSON || !response.authenticatorData || !response.publicKey)
        return null;
    try {
        if (!checkClientData(response.clientDataJSON, "webauthn.create", challenge, origin))
            return null;
        const authData = Buffer.from(response.authenticatorData, "base64url");
        if (!checkAuthData(authData, origin))
            return null;
        const publicKey = node_crypto_1.default.createPublicKey({
            key: Buffer.from(response.publicKey, "base64url"),
            format: "der",
            type: "spki",
        });
        return {
            key_id: Buffer.from(cred.rawId, "base64url").toString("base64"),
            public_key: publicKey.export({ format: "pem", type: "spki" }).toString(),
            counter: authData.readUInt32BE(33),
        };
    }
    catch {
        return null;
    }
}
async function findCredential(credential, user_id) {
    const cred = parseCredential(credential);
    if (!cred?.rawId)
        return null;
    const raw = Buffer.from(cred.rawId, "base64url");
    return database_1.SecurityKey.findOne({
        where: {
            key_id: (0, typeorm_1.In)([raw.toString("base64"), raw.toString("base64url")]),
            ...(user_id ? { user_id } : {}),
        },
    });
}
async function verifyAssertion(credential, challenge, origin, key, requireUserVerification = false) {
    const cred = parseCredential(credential);
    const response = cred?.response;
    if (!response?.clientDataJSON || !response.authenticatorData || !response.signature)
        return false;
    try {
        const clientData = checkClientData(response.clientDataJSON, "webauthn.get", challenge, origin);
        if (!clientData)
            return false;
        const authData = Buffer.from(response.authenticatorData, "base64url");
        if (!checkAuthData(authData, origin, requireUserVerification))
            return false;
        const signed = Buffer.concat([authData, node_crypto_1.default.createHash("sha256").update(clientData).digest()]);
        const publicKey = node_crypto_1.default.createPublicKey(key.public_key);
        const signature = Buffer.from(response.signature, "base64url");
        const valid = publicKey.asymmetricKeyType === "ed25519"
            ? node_crypto_1.default.verify(null, signed, publicKey, signature)
            : node_crypto_1.default.verify("sha256", signed, { key: publicKey, dsaEncoding: "der" }, signature);
        if (!valid)
            return false;
        const counter = authData.readUInt32BE(33);
        if (counter !== 0 || key.counter !== 0) {
            if (counter <= key.counter)
                return false;
        }
        key.counter = counter;
        await key.save();
        return true;
    }
    catch {
        return false;
    }
}
async function mfaChallenge(req, user_id) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, mfa_enabled: true, totp_secret: true, data: true },
    });
    const keys = await database_1.SecurityKey.find({ where: { user_id } });
    const origin = requestOrigin(req);
    const methods = [];
    let ch;
    if (keys.length) {
        const { challenge, options } = assertionOptions(origin, keys);
        ch = challenge;
        methods.push({ type: "webauthn", challenge: options });
    }
    if (user.mfa_enabled && user.totp_secret)
        methods.push({ type: "totp", backup_codes_allowed: true });
    if (await smsPhone(user_id))
        methods.push({ type: "sms" });
    if (methods.length)
        methods.push({ type: "backup" });
    else if (user.data?.hash)
        methods.push({ type: "password" });
    return { ticket: (0, exports.signTicket)({ typ: "mfa", uid: user_id, ch, origin }), methods };
}
exports.FAILED_CODE_ATTEMPTS = 20;
exports.FAILED_CODE_WINDOW_SECONDS = 15 * 60;
const GUESSABLE_METHODS = new Set(["totp", "backup", "sms", "password"]);
const failedCodeKey = (user_id) => `${user_id}:failed-mfa-code`;
async function verifyMfaMethod(user_id, type, data, ticket) {
    if (ticket.uid !== user_id || (ticket.typ !== "login" && ticket.typ !== "mfa"))
        return false;
    if (typeof data === "string" && data.length > 16384)
        return false;
    if (!GUESSABLE_METHODS.has(type))
        return checkMfaMethod(user_id, type, data, ticket);
    const attempt = await database_1.RateLimit.hit(failedCodeKey(user_id), user_id, exports.FAILED_CODE_ATTEMPTS + 1, exports.FAILED_CODE_WINDOW_SECONDS);
    if (attempt.hits > exports.FAILED_CODE_ATTEMPTS)
        return false;
    if (!(await checkMfaMethod(user_id, type, data, ticket)))
        return false;
    await database_1.RateLimit.query(`UPDATE rate_limits SET hits = hits - 1 WHERE id = $1 AND hits > 0`, [failedCodeKey(user_id)]);
    return true;
}
async function checkMfaMethod(user_id, type, data, ticket) {
    if (type === "totp" || type === "backup") {
        const user = await database_1.User.findOneOrFail({
            where: { id: user_id },
            select: { id: true, totp_secret: true, mfa_enabled: true },
        });
        if (type === "totp" && !user.mfa_enabled)
            return false;
        if (type === "backup" && !user.mfa_enabled && !(await database_1.SecurityKey.count({ where: { user_id } })))
            return false;
        if (type === "totp" && user.mfa_enabled && verifyTotp(user.totp_secret, data))
            return true;
        return consumeBackupCode(user_id, data);
    }
    if (type === "password") {
        if (ticket.typ !== "mfa")
            return false;
        const user = await database_1.User.findOneOrFail({
            where: { id: user_id },
            select: { id: true, data: true, mfa_enabled: true },
        });
        if (user.mfa_enabled || (await database_1.SecurityKey.count({ where: { user_id } })))
            return false;
        return typeof data === "string" && !!user.data?.hash && bcrypt_1.default.compare(data, user.data.hash);
    }
    if (type === "sms") {
        const phone = await smsPhone(user_id);
        return !!phone && !!phoneVerification_1.PhoneVerification.verify(phone, data, user_id);
    }
    if (type === "webauthn") {
        if (!ticket.ch || !ticket.origin)
            return false;
        const key = await findCredential(data, user_id);
        return !!key && verifyAssertion(data, ticket.ch, ticket.origin, key);
    }
    return false;
}
function recentMfaToken(req) {
    const header = req.headers["x-discord-mfa-authorization"];
    if (typeof header === "string")
        return header;
    return req.headers.cookie
        ?.split("; ")
        .find((x) => x.startsWith("__Secure-recent_mfa="))
        ?.slice("__Secure-recent_mfa=".length);
}
function hasRecentMfa(req) {
    const decoded = readTicket(recentMfaToken(req), "mfa_verified");
    return decoded?.uid === req.user_id;
}
async function requireMfa(req, opts = {}) {
    if (hasRecentMfa(req))
        return;
    if (typeof opts.password === "string") {
        const user = await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: { id: true, data: true, mfa_enabled: true },
        });
        const keys = await database_1.SecurityKey.count({ where: { user_id: req.user_id } });
        if (!user.mfa_enabled && !keys && user.data?.hash) {
            if (await bcrypt_1.default.compare(opts.password, user.data.hash))
                return;
            throw (0, exports.passwordMismatch)();
        }
    }
    throw new ResponseError(401, {
        message: "Two factor is required for this operation",
        code: 60003,
        mfa: await mfaChallenge(req, req.user_id),
    });
}
async function requireMfaIfEnabled(req) {
    const user = await database_1.User.findOneOrFail({ where: { id: req.user_id }, select: { id: true, mfa_enabled: true } });
    if (!user.mfa_enabled && !(await database_1.SecurityKey.count({ where: { user_id: req.user_id } })))
        return;
    const code = req.body?.code;
    if (typeof code !== "string" || !code || hasRecentMfa(req))
        return requireMfa(req);
    if (!(await throttledCodeAttempt(req.user_id, () => verifyMfaMethod(req.user_id, user.mfa_enabled ? "totp" : "backup", code, { typ: "mfa", uid: req.user_id }))))
        throw (0, exports.MfaInvalidCode)();
}
function issueRecentMfa(res, user_id) {
    const token = (0, exports.signTicket)({ typ: "mfa_verified", uid: user_id });
    res.cookie("__Secure-recent_mfa", token, {
        maxAge: 300000,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
    });
    return token;
}
async function loginMfaResponse(req, user, extra = {}) {
    const keys = await database_1.SecurityKey.find({ where: { user_id: user.id } });
    const totp = !!(user.mfa_enabled && user.totp_secret);
    if (!totp && !keys.length)
        return null;
    const sms = !!(await smsPhone(user.id));
    const origin = requestOrigin(req);
    const assertion = keys.length ? assertionOptions(origin, keys) : null;
    return {
        user_id: user.id,
        token: null,
        mfa: true,
        sms,
        totp,
        backup: true,
        webauthn: assertion?.options ?? null,
        ticket: (0, exports.signTicket)({ ...extra, typ: "login", uid: user.id, ch: assertion?.challenge, origin }),
        login_instance_id: node_crypto_1.default.randomUUID(),
    };
}
async function emitUserUpdate(user_id) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((x) => [x, true])),
    });
    await (0, util_1.emitEvent)({
        event: "USER_UPDATE",
        user_id,
        data: { ...user.toPrivateUser(), authenticator_types: await (0, exports.authenticatorTypes)(user_id) },
    });
}
async function emitUserEvent(user_id, event, data) {
    await (0, util_1.emitEvent)({ event: event, user_id, data });
}
async function freshBackupCodes(user_id) {
    await database_1.BackupCode.update({ user: { id: user_id } }, { expired: true });
    const codes = (0, database_1.generateMfaBackupCodes)(user_id);
    await Promise.all(codes.map((x) => x.save()));
    return codes;
}
const serializeBackupCodes = (user_id, codes) => codes.map((x) => ({ user_id, code: x.code, consumed: x.consumed }));
exports.serializeBackupCodes = serializeBackupCodes;
const passwordMismatch = (field = "password") => new ResponseError(400, {
    message: "Password does not match.",
    code: 50018,
    errors: {
        [field]: {
            _errors: [{ code: "PASSWORD_DOES_NOT_MATCH", message: "Password does not match." }],
        },
    },
});
exports.passwordMismatch = passwordMismatch;
async function requireAccountPassword(req) {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, data: true, mfa_enabled: true },
    });
    const password = req.body?.password;
    if (user.data?.hash && !(typeof password === "string" && (await bcrypt_1.default.compare(password, user.data.hash))))
        throw (0, exports.passwordMismatch)();
    if (user.mfa_enabled)
        await requireMfa(req);
}
async function revokeSessions(user_id, except) {
    const sessions = await database_1.Session.find({ where: { user_id }, select: { session_id: true } });
    for (const session of sessions) {
        if (session.session_id === except)
            continue;
        await (0, util_1.emitEvent)({
            session_id: session.session_id,
            event: "SB_SESSION_REMOVE",
            origin: "Sessions revoked",
        });
        await database_1.Session.delete({ session_id: session.session_id });
    }
    await (0, e2ee_1.revokeStaleE2eeDevices)(user_id);
}
async function restartOtherSessions(req) {
    const user = await database_1.User.findOneOrFail({ where: { id: req.user_id }, select: { id: true, data: true } });
    await database_1.User.update({ id: user.id }, { data: { ...user.data, valid_tokens_since: new Date() } });
    await revokeSessions(user.id, req.session?.session_id);
    return (await (0, util_1.generateToken)(user.id, false, undefined, req.session));
}
const currentToken = (req) => (req.headers.authorization ?? "").replace(/^(Bot|Bearer) /, "");
exports.currentToken = currentToken;
//# sourceMappingURL=mfa.js.map