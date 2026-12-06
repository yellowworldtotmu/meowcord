export interface AutomodMentionSpamRuleSchema {
    mention_total_limit: number;
    mention_raid_protection_enabled: boolean;
}
export type AutomodSuspectedSpamRuleSchema = Record<string, never>;
export interface AutomodCommonlyFlaggedWordsRuleSchema {
    allow_list: [string];
    presets: [number];
}
export interface AutomodCustomWordsRuleSchema {
    allow_list: [string];
    keyword_filter: [string];
    regex_patterns: [string];
}
export interface AutomodRuleSchema {
    creator_id: string;
    enabled: boolean;
    event_type: number;
    exempt_channels: [string];
    exempt_roles: [string];
    guild_id: string;
    name: string;
    position: number;
    trigger_type: number;
    trigger_metadata: AutomodMentionSpamRuleSchema | AutomodSuspectedSpamRuleSchema | AutomodCommonlyFlaggedWordsRuleSchema | AutomodCustomWordsRuleSchema;
}
export interface AutomodRuleSchemaWithId extends AutomodRuleSchema {
    id: string;
}
//# sourceMappingURL=AutomodRuleSchema.d.ts.map