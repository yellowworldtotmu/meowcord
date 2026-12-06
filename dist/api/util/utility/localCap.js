"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blockingAutomatedBrowsers = exports.isCapContext = exports.CAP_CHALLENGE_BOUNDS = exports.CAP_CONTEXTS = void 0;
exports.capChallengeParameters = capChallengeParameters;
exports.captchaSolveTime = captchaSolveTime;
exports.createRegistrationChallenge = createRegistrationChallenge;
exports.redeemRegistrationChallenge = redeemRegistrationChallenge;
exports.consumeRegistrationToken = consumeRegistrationToken;
exports.registrationTokenAvailable = registrationTokenAvailable;
const Sql_1 = require("@spacebar/database/Sql");
const node_crypto_1 = require("node:crypto");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const automationSignals_1 = require("./automationSignals");
exports.CAP_CONTEXTS = ["register", "login", "password_reset"];
exports.CAP_CHALLENGE_BOUNDS = {
    count: { min: 1, max: 500 },
    size: { min: 16, max: 64 },
    difficulty: { min: 1, max: 8 },
};
const isCapContext = (value) => exports.CAP_CONTEXTS.includes(value);
exports.isCapContext = isCapContext;
const scopeOf = (context) => (context === "register" ? "fosscord-registration" : `fosscord-${context.replace("_", "-")}`);
const tokenKey = (token, context) => `cap-token:${context === "register" ? "" : `${context}:`}${(0, node_crypto_1.createHash)("sha256").update(token).digest("hex")}`;
const signingKey = (context) => (0, node_crypto_1.createHmac)("sha256", util_1.Config.get().security.requestSignature).update(scopeOf(context)).digest("hex");
const acceptedKeys = (token, context) => [...new Set([tokenKey(token, context), tokenKey(token, "register")])];
const clamp = (value, { min, max }, fallback) => typeof value === "number" && Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback;
function capChallengeParameters(context) {
    const { challenges } = util_1.Config.get().security.captcha;
    const configured = (context === "password_reset" ? challenges?.passwordReset : challenges?.[context]) ?? {};
    return {
        challengeCount: clamp(configured.count, exports.CAP_CHALLENGE_BOUNDS.count, 64),
        challengeSize: clamp(configured.size, exports.CAP_CHALLENGE_BOUNDS.size, 32),
        challengeDifficulty: clamp(configured.difficulty, exports.CAP_CHALLENGE_BOUNDS.difficulty, 5),
    };
}
const SOLVE_TIME_TTL = 10 * 60 * 1000;
const solveTimes = new Map();
const issuedAt = (token) => {
    if (typeof token !== "string")
        return null;
    try {
        const iat = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"))?.iat;
        return typeof iat === "number" && Number.isFinite(iat) ? iat : null;
    }
    catch {
        return null;
    }
};
const rememberSolveTime = (token, challengeToken) => {
    const iat = issuedAt(challengeToken);
    if (iat === null)
        return;
    const now = Date.now();
    for (const [key, entry] of solveTimes)
        if (entry.expires <= now)
            solveTimes.delete(key);
    if (solveTimes.size >= 10_000)
        solveTimes.delete(solveTimes.keys().next().value);
    solveTimes.set(tokenKey(token, "register"), { ms: Math.max(0, now - iat), expires: now + SOLVE_TIME_TTL });
};
function captchaSolveTime(token) {
    if (!token || typeof token !== "string" || token.length > 512)
        return null;
    const entry = solveTimes.get(tokenKey(token, "register"));
    return entry && entry.expires > Date.now() ? entry.ms : null;
}
const blockingAutomatedBrowsers = () => util_1.Config.get().security.captcha.blockAutomatedBrowsers !== false;
exports.blockingAutomatedBrowsers = blockingAutomatedBrowsers;
async function createRegistrationChallenge(context = "register") {
    const { generateChallenge } = await import("capjs-core");
    const blockAutomatedBrowsers = (0, exports.blockingAutomatedBrowsers)();
    const challenge = await generateChallenge(signingKey(context), {
        scope: scopeOf(context),
        ...capChallengeParameters(context),
        instrumentation: { blockAutomatedBrowsers, obfuscationLevel: 1 },
        expiresMs: 300_000,
    });
    if (blockAutomatedBrowsers && "instrumentation" in challenge && challenge.instrumentation)
        challenge.instrumentation = (0, automationSignals_1.withAutomationSignals)(challenge.instrumentation);
    return challenge;
}
async function redeemRegistrationChallenge(body, context = "register") {
    if (!body || typeof body !== "object" || Array.isArray(body) || JSON.stringify(body).length > 16_384)
        return { success: false, reason: "invalid_body" };
    const { validateChallenge } = await import("capjs-core");
    const submitted = body;
    const result = await validateChallenge(signingKey(context), submitted, {
        scope: scopeOf(context),
        tokenTtlMs: 300_000,
        consumeNonce: async (signature, ttl) => {
            const rows = await database_1.RateLimit.query(`INSERT INTO rate_limits (id, executor_id, hits, blocked, expires_at) VALUES ($1, 'cap', 0, false, $2)
                 ON CONFLICT (id) DO NOTHING RETURNING id`, [`cap-nonce:${signature}`, new Date(Date.now() + ttl)]);
            return rows.length === 1;
        },
    });
    if (!result.success)
        return { success: false, reason: result.reason };
    if ((0, exports.blockingAutomatedBrowsers)() && (0, automationSignals_1.tokenHasInstrumentation)(submitted.token)) {
        const verdict = (0, automationSignals_1.judgeAutomation)(submitted.instr?.p);
        if (verdict.automated) {
            console.log(`[Cap] refused an automated browser for ${context}: ${verdict.reasons.join(", ")}`);
            return { success: false, reason: "automated_browser" };
        }
    }
    await database_1.RateLimit.query(`INSERT INTO rate_limits (id, executor_id, hits, blocked, expires_at) VALUES ($1, 'cap', 0, false, $2)`, [
        tokenKey(result.token, context),
        new Date(result.expires),
    ]);
    if (context === "register")
        rememberSolveTime(result.token, submitted.token);
    return { success: true, token: result.token, expires: result.expires };
}
const placeholders = (count, offset = 0) => Array.from({ length: count }, (_, index) => `$${index + offset + 1}`).join(", ");
async function consumeRegistrationToken(token, context = "register") {
    if (!token || token.length > 512)
        return false;
    const keys = acceptedKeys(token, context);
    const rows = await database_1.RateLimit.query((0, Sql_1.sqlReturning)(`DELETE FROM rate_limits WHERE id IN (${placeholders(keys.length)}) AND expires_at > $${keys.length + 1} RETURNING id`), [
        ...keys,
        new Date(),
    ]);
    return rows.length >= 1;
}
async function registrationTokenAvailable(token, context = "register") {
    if (!token || token.length > 512)
        return false;
    const keys = acceptedKeys(token, context);
    const rows = await database_1.RateLimit.query(`SELECT 1 FROM rate_limits WHERE id IN (${placeholders(keys.length)}) AND expires_at > $${keys.length + 1} LIMIT 1`, [...keys, new Date()]);
    return rows.length === 1;
}
//# sourceMappingURL=localCap.js.map