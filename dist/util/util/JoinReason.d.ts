export type JoinReasonSignal = "too_short" | "repeated" | "keyboard_mash" | "duplicate";
export declare const JOIN_REASON_SIGNAL_LABELS: Record<JoinReasonSignal, string>;
export declare const normalizeJoinReason: (reason: string) => string;
export declare function joinReasonSignals(reason: string | null | undefined, duplicates?: number): JoinReasonSignal[];
//# sourceMappingURL=JoinReason.d.ts.map