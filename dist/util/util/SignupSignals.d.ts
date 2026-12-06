import type { AutomodSignupConfiguration } from "../config/types/AutomodConfiguration";
export type SignupSignalName = "disposable_email" | "similar_names" | "same_password" | "fast_captcha";
export interface SignupSignal {
    name: SignupSignalName;
    weight: number;
    detail: string;
}
export type SignupVerdict = "allow" | "log" | "hold" | "refuse";
export interface SignupInput {
    username: string;
    email?: string | null;
    passwordKey?: string | null;
    solveMs?: number | null;
    at?: number;
}
export declare const emailDomainOf: (email: string | null | undefined) => string | null;
export declare function isDisposableEmail(email: string | null | undefined, allowed?: string[]): boolean;
export declare function isDeniedEmail(email: string | null | undefined, denied?: string[]): boolean;
export declare function usernameStem(username: string): {
    stem: string;
    prefix: string;
};
export declare class SignupTracker {
    private recent;
    reset(): void;
    get size(): number;
    private prune;
    record(input: SignupInput, config: Pick<AutomodSignupConfiguration, "windowMinutes">): void;
    similar(input: SignupInput, config: Pick<AutomodSignupConfiguration, "windowMinutes">): {
        names: number;
        passwords: number;
    };
}
export declare function scoreSignup(input: SignupInput, config: AutomodSignupConfiguration, tracker: SignupTracker): {
    score: number;
    signals: SignupSignal[];
    verdict: SignupVerdict;
};
//# sourceMappingURL=SignupSignals.d.ts.map