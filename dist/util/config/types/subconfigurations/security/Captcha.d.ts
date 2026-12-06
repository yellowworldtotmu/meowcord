export declare class CapChallengeConfiguration {
    count: number;
    size: number;
    difficulty: number;
    constructor(count: number, size: number, difficulty: number);
}
export declare class CapChallengesConfiguration {
    register: CapChallengeConfiguration;
    login: CapChallengeConfiguration;
    passwordReset: CapChallengeConfiguration;
}
export declare class CaptchaConfiguration {
    capMode: "core" | "standalone";
    enabled: boolean;
    sitekey: string | null;
    secret: string | null;
    instance: string | null;
    blockAutomatedBrowsers: boolean;
    challenges: CapChallengesConfiguration;
}
//# sourceMappingURL=Captcha.d.ts.map