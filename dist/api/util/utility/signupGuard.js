"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signupPasswordKey = exports.signupTracker = void 0;
exports.assessSignup = assessSignup;
exports.logSignupAssessment = logSignupAssessment;
const node_crypto_1 = require("node:crypto");
const util_1 = require("@spacebar/util");
const SignupSignals_1 = require("@spacebar/util/util/SignupSignals");
const instanceAutomod_1 = require("./instanceAutomod");
const localCap_1 = require("./localCap");
const automodPolicy_1 = require("./automodPolicy");
const PASSWORD_KEY = (0, node_crypto_1.randomBytes)(32);
exports.signupTracker = new SignupSignals_1.SignupTracker();
const signupPasswordKey = (password) => (0, node_crypto_1.createHmac)("sha256", PASSWORD_KEY).update(password, "utf8").digest("hex").slice(0, 16);
exports.signupPasswordKey = signupPasswordKey;
const summarize = (result) => `score ${result.score}: ${result.signals.map((signal) => signal.detail).join(", ")}`.slice(0, 200);
async function assessSignup(input) {
    const config = util_1.Config.get().automod.signup;
    if (!config.enabled)
        return null;
    if ((0, SignupSignals_1.isDeniedEmail)(input.email, config.deniedEmailDomains)) {
        await (0, instanceAutomod_1.recordAutomodAction)({
            username: input.username.slice(0, 64),
            rule: "signup_bot",
            term: `email domain ${(0, SignupSignals_1.emailDomainOf)(input.email)} is denied`,
            source: "registration",
            action: "block",
        }).catch(() => undefined);
        throw (0, util_1.FieldErrors)({ email: { code: "EMAIL_DOMAIN_NOT_ALLOWED", message: "This instance doesn't accept signups from this email provider. Use another email address." } });
    }
    const signup = { username: input.username, email: input.email, passwordKey: input.passwordKey, solveMs: (0, localCap_1.captchaSolveTime)(input.captchaToken) };
    const scored = (0, SignupSignals_1.scoreSignup)(signup, config, exports.signupTracker);
    exports.signupTracker.record(signup, config);
    const dryRun = (0, automodPolicy_1.rulePolicy)("signupBot").dryRun && (scored.verdict === "hold" || scored.verdict === "refuse");
    const result = dryRun ? { ...scored, verdict: "log" } : scored;
    const assessment = { ...result, summary: summarize(result), wouldAction: dryRun ? scored.verdict : undefined };
    if (result.verdict === "refuse") {
        await (0, instanceAutomod_1.recordAutomodAction)({ username: input.username.slice(0, 64), rule: "signup_bot", term: assessment.summary, source: "registration", action: "block" }).catch(() => undefined);
        throw (0, util_1.FieldErrors)({
            username: { code: "SIGNUP_REFUSED", message: "This signup looks automated, so this instance refused it. Contact the instance staff if you think this is a mistake." },
        });
    }
    return assessment;
}
async function logSignupAssessment(user, assessment) {
    if (!assessment || (assessment.verdict !== "log" && assessment.verdict !== "hold"))
        return;
    await (0, instanceAutomod_1.recordAutomodAction)({
        user_id: user.id,
        username: user.username,
        rule: "signup_bot",
        term: assessment.summary,
        source: "registration",
        action: assessment.verdict === "hold" ? "hold" : "log",
        would_action: assessment.wouldAction === "refuse" ? "block" : (assessment.wouldAction ?? null),
    }).catch((error) => console.error("[Automod] couldn't log a signup", error));
}
//# sourceMappingURL=signupGuard.js.map