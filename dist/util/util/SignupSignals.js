"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignupTracker = exports.emailDomainOf = void 0;
exports.isDisposableEmail = isDisposableEmail;
exports.isDeniedEmail = isDeniedEmail;
exports.usernameStem = usernameStem;
exports.scoreSignup = scoreSignup;
const DisposableEmailDomains_1 = require("./DisposableEmailDomains");
const ScamLinks_1 = require("./ScamLinks");
const MAX_RECENT = 5000;
const PREFIX_LENGTH = 6;
const emailDomainOf = (email) => {
    const at = email?.lastIndexOf("@") ?? -1;
    if (!email || at < 1)
        return null;
    return email
        .slice(at + 1)
        .trim()
        .toLowerCase()
        .replace(/\.+$/, "");
};
exports.emailDomainOf = emailDomainOf;
const disposable = new Set(DisposableEmailDomains_1.DISPOSABLE_EMAIL_DOMAINS);
function isDisposableEmail(email, allowed = []) {
    const domain = (0, exports.emailDomainOf)(email);
    if (!domain || allowed.some((entry) => (0, ScamLinks_1.hostMatches)(domain, entry)))
        return false;
    const parts = domain.split(".");
    for (let index = 0; index < parts.length - 1; index++)
        if (disposable.has(parts.slice(index).join(".")))
            return true;
    return false;
}
function isDeniedEmail(email, denied = []) {
    const domain = (0, exports.emailDomainOf)(email);
    return !!domain && denied.some((entry) => (0, ScamLinks_1.hostMatches)(domain, entry));
}
function usernameStem(username) {
    const folded = username
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\p{Cf}/gu, "");
    const stem = folded.replace(/[\d_.\-\s]+$/u, "").replace(/^[\d_.\-\s]+/u, "");
    const letters = folded.replace(/[^\p{L}]/gu, "");
    return { stem: stem.length >= 3 ? stem : "", prefix: letters.length > PREFIX_LENGTH ? letters.slice(0, PREFIX_LENGTH) : "" };
}
class SignupTracker {
    recent = [];
    reset() {
        this.recent = [];
    }
    get size() {
        return this.recent.length;
    }
    prune(now, windowMs) {
        const since = now - windowMs;
        const first = this.recent.findIndex((entry) => entry.at >= since);
        this.recent = first === -1 ? [] : this.recent.slice(first);
    }
    record(input, config) {
        const now = input.at ?? Date.now();
        this.prune(now, Math.max(1, config.windowMinutes) * 60_000);
        const { stem, prefix } = usernameStem(input.username);
        this.recent.push({ at: now, stem, prefix, passwordKey: input.passwordKey ?? null });
        if (this.recent.length > MAX_RECENT)
            this.recent.splice(0, this.recent.length - MAX_RECENT);
    }
    similar(input, config) {
        const now = input.at ?? Date.now();
        this.prune(now, Math.max(1, config.windowMinutes) * 60_000);
        const { stem, prefix } = usernameStem(input.username);
        const names = this.recent.filter((entry) => (stem && entry.stem === stem) || (prefix && entry.prefix === prefix)).length;
        const passwords = input.passwordKey ? this.recent.filter((entry) => entry.passwordKey === input.passwordKey).length : 0;
        return { names, passwords };
    }
}
exports.SignupTracker = SignupTracker;
function scoreSignup(input, config, tracker) {
    const signals = [];
    if (config.disposableEmailWeight > 0 && isDisposableEmail(input.email, config.allowedEmailDomains))
        signals.push({ name: "disposable_email", weight: config.disposableEmailWeight, detail: `email at ${(0, exports.emailDomainOf)(input.email)}` });
    const { names, passwords } = tracker.similar(input, config);
    if (config.similarNameWeight > 0 && config.similarNameLimit > 0 && names >= config.similarNameLimit)
        signals.push({ name: "similar_names", weight: config.similarNameWeight, detail: `${names} similar usernames in ${config.windowMinutes} minutes` });
    if (config.samePasswordWeight > 0 && config.samePasswordLimit > 0 && passwords >= config.samePasswordLimit)
        signals.push({ name: "same_password", weight: config.samePasswordWeight, detail: `${passwords} other signups used the same password in ${config.windowMinutes} minutes` });
    if (config.fastCaptchaWeight > 0 && config.fastCaptchaMs > 0 && typeof input.solveMs === "number" && input.solveMs >= 0 && input.solveMs < config.fastCaptchaMs)
        signals.push({ name: "fast_captcha", weight: config.fastCaptchaWeight, detail: `captcha solved in ${input.solveMs} ms` });
    const score = signals.reduce((sum, signal) => sum + signal.weight, 0);
    const reached = (threshold) => threshold > 0 && score >= threshold;
    const verdict = reached(config.refuseScore) ? "refuse" : reached(config.holdScore) ? "hold" : reached(config.logScore) ? "log" : "allow";
    return { score, signals, verdict };
}
//# sourceMappingURL=SignupSignals.js.map