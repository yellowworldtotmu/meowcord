import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { AutomodAction, AutomodRuleEventType, AutomodRuleTriggerMetadata, AutomodRuleTriggerType } from "@spacebar/schemas";
export declare class AutomodRule extends BaseClass {
    creator_id?: string | null;
    creator: User;
    enabled: boolean;
    event_type: AutomodRuleEventType;
    exempt_channels: string[];
    exempt_roles: string[];
    guild_id: string;
    name: string;
    position: number;
    trigger_type: AutomodRuleTriggerType;
    trigger_metadata?: AutomodRuleTriggerMetadata | null;
    actions: AutomodAction[];
    toJSON(): {
        id: string;
        guild_id: string;
        name: string;
        creator_id: string | null;
        event_type: AutomodRuleEventType;
        trigger_type: AutomodRuleTriggerType;
        trigger_metadata: AutomodRuleTriggerMetadata;
        actions: AutomodAction[];
        enabled: boolean;
        exempt_roles: string[];
        exempt_channels: string[];
        position: number;
    };
}
//# sourceMappingURL=AutomodRule.d.ts.map