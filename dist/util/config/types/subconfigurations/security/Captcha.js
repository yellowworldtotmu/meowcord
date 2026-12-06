"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CaptchaConfiguration = exports.CapChallengesConfiguration = exports.CapChallengeConfiguration = void 0;
class CapChallengeConfiguration {
    count;
    size;
    difficulty;
    constructor(count, size, difficulty) {
        this.count = count;
        this.size = size;
        this.difficulty = difficulty;
    }
}
exports.CapChallengeConfiguration = CapChallengeConfiguration;
class CapChallengesConfiguration {
    register = new CapChallengeConfiguration(64, 32, 5);
    login = new CapChallengeConfiguration(16, 32, 5);
    passwordReset = new CapChallengeConfiguration(16, 32, 5);
}
exports.CapChallengesConfiguration = CapChallengesConfiguration;
class CaptchaConfiguration {
    capMode = "core";
    enabled = false;
    sitekey = null;
    secret = null;
    instance = null;
    blockAutomatedBrowsers = true;
    challenges = new CapChallengesConfiguration();
}
exports.CaptchaConfiguration = CaptchaConfiguration;
//# sourceMappingURL=Captcha.js.map