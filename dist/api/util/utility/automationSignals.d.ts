export declare function withAutomationSignals(instrumentation: string): string;
export interface AutomationVerdict {
    automated: boolean;
    reasons: string[];
}
export declare function judgeAutomation(probe: unknown): AutomationVerdict;
export declare function tokenHasInstrumentation(token: unknown): boolean;
//# sourceMappingURL=automationSignals.d.ts.map