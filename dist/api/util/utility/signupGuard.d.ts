import { scoreSignup, SignupTracker } from "@spacebar/util/util/SignupSignals";
export declare const signupTracker: SignupTracker;
export declare const signupPasswordKey: (password: string) => string;
export type SignupAssessment = ReturnType<typeof scoreSignup> & {
    summary: string;
    wouldAction?: "hold" | "refuse";
};
export declare function assessSignup(input: {
    username: string;
    email?: string | null;
    passwordKey?: string | null;
    captchaToken?: string | null;
}): Promise<SignupAssessment | null>;
export declare function logSignupAssessment(user: {
    id: string;
    username: string;
}, assessment: SignupAssessment | null): Promise<void>;
//# sourceMappingURL=signupGuard.d.ts.map