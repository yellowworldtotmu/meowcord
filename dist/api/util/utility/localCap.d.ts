export declare const CAP_CONTEXTS: readonly ["register", "login", "password_reset"];
export type CapContext = (typeof CAP_CONTEXTS)[number];
export declare const CAP_CHALLENGE_BOUNDS: {
    count: {
        min: number;
        max: number;
    };
    size: {
        min: number;
        max: number;
    };
    difficulty: {
        min: number;
        max: number;
    };
};
export declare const isCapContext: (value: unknown) => value is CapContext;
export declare function capChallengeParameters(context: CapContext): {
    challengeCount: number;
    challengeSize: number;
    challengeDifficulty: number;
};
export declare function captchaSolveTime(token: string | null | undefined): number | null;
export declare const blockingAutomatedBrowsers: () => boolean;
export declare function createRegistrationChallenge(context?: CapContext): Promise<import("capjs-core", { with: { "resolution-mode": "import" } }).ChallengeResult>;
export declare function redeemRegistrationChallenge(body: unknown, context?: CapContext): Promise<{
    success: boolean;
    reason: string;
    token?: undefined;
    expires?: undefined;
} | {
    reason?: undefined;
    success: boolean;
    token: string;
    expires: number;
}>;
export declare function consumeRegistrationToken(token: string, context?: CapContext): Promise<boolean>;
export declare function registrationTokenAvailable(token: string, context?: CapContext): Promise<boolean>;
//# sourceMappingURL=localCap.d.ts.map