import type { AutomodQuarantineConfiguration } from "../config/types/AutomodConfiguration";
export type QuarantineReason = "links" | "attachments" | "embeds" | "mentions" | "dms";
export interface QuarantineContent {
    content?: string | null;
    attachments?: number;
    embeds?: number;
    ownHosts?: string[];
}
export declare function quarantineEndsAt(accountCreatedAt: number, config: Pick<AutomodQuarantineConfiguration, "enabled" | "hours">, now?: number): number | null;
export declare function quarantineViolation(message: QuarantineContent, config: AutomodQuarantineConfiguration): QuarantineReason | null;
export declare function quarantineMessage(reason: QuarantineReason, config: AutomodQuarantineConfiguration, endsAt: number): string;
//# sourceMappingURL=Quarantine.d.ts.map