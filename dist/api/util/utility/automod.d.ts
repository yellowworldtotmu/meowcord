import { AutomodRule, Channel } from "@spacebar/database";
import { Permissions } from "@spacebar/util";
import { AutomodAction, AutomodRuleEventType, AutomodRuleTriggerType } from "@spacebar/schemas";
export declare const AUTOMOD_QUARANTINE_FLAGS: number;
export declare function findHarmfulLink(content: string): string | null;
export declare function assertNoHarmfulLinks(content?: string | null): void;
interface MessageContext {
    guild_id: string;
    channel: Channel;
    user_id: string;
    content?: string | null;
    permission?: Permissions;
    message_id?: string;
    title?: boolean;
}
export declare function checkAutomod(opts: MessageContext): Promise<void>;
export declare function checkMemberProfile(guild_id: string, user_id: string, event: "guild_join" | "username_update"): Promise<void>;
export declare function onGuildMemberJoin(guild_id: string, user_id: string, invite?: string | null): Promise<void>;
export declare function checkProfileAcrossGuilds(user_id: string): Promise<void>;
type RuleBody = Partial<{
    name: string;
    event_type: number;
    trigger_type: number;
    trigger_metadata: Record<string, unknown> | null;
    actions: {
        type: number;
        metadata?: Record<string, unknown>;
    }[];
    enabled: boolean;
    exempt_roles: string[];
    exempt_channels: string[];
    position: number;
}>;
export declare function validateAutomodRule(guild_id: string, body: RuleBody, existing?: AutomodRule): Promise<{
    name: string;
    event_type: AutomodRuleEventType;
    trigger_type: AutomodRuleTriggerType;
    trigger_metadata: AutomodRule["trigger_metadata"];
    actions: AutomodAction[];
    enabled: boolean;
    exempt_roles: string[];
    exempt_channels: string[];
}>;
export {};
//# sourceMappingURL=automod.d.ts.map