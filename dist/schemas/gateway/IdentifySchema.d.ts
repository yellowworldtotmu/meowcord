import { ActivitySchema } from "@spacebar/schemas";
export declare const IdentifySchema: {
    token: StringConstructor;
    $intents: BigIntConstructor;
    $properties: ObjectConstructor;
    $presence: {
        $afk: BooleanConstructor;
        status: StringConstructor;
        $activities: ObjectConstructor[];
        $since: NumberConstructor;
    };
    $compress: BooleanConstructor;
    $large_threshold: NumberConstructor;
    $shard: BigIntConstructor[];
    $guild_subscriptions: BooleanConstructor;
    $capabilities: NumberConstructor;
    $client_state: ObjectConstructor;
    $clientState: ObjectConstructor;
    $v: NumberConstructor;
    $version: NumberConstructor;
    $qos_token: StringConstructor;
};
export interface IdentifySchema {
    token: string;
    properties: {
        os?: string;
        os_atch?: string;
        browser?: string;
        device?: string;
        $os?: string;
        $browser?: string;
        $device?: string;
        browser_user_agent?: string;
        browser_version?: string;
        os_version?: string;
        referrer?: string;
        referring_domain?: string;
        referrer_current?: string;
        referring_domain_current?: string;
        release_channel?: "stable" | "dev" | "ptb" | "canary";
        client_build_number?: number;
        client_event_source?: string;
        client_version?: string;
        system_locale?: string;
        qos_token?: string;
    };
    intents?: bigint;
    presence?: ActivitySchema;
    compress?: boolean;
    large_threshold?: number;
    largeThreshold?: number;
    /**
     * @minItems 2
     * @maxItems 2
     */
    shard?: bigint[];
    guild_subscriptions?: boolean;
    capabilities?: number;
    client_state?: {
        guild_hashes?: unknown;
        highest_last_message_id?: number;
        read_state_version?: number;
        user_guild_settings_version?: number;
        user_settings_version?: number;
        useruser_guild_settings_version?: number;
        private_channels_version?: number;
        guild_versions?: unknown;
        api_code_version?: number;
        initial_guild_id?: string;
    };
    clientState?: {
        guildHashes?: unknown;
        highestLastMessageId?: number;
        readStateVersion?: number;
        userGuildSettingsVersion?: number;
        useruserGuildSettingsVersion?: number;
        guildVersions?: unknown;
        apiCodeVersion?: number;
        initialGuildId?: string;
    };
    v?: number;
    qos_token?: string;
}
//# sourceMappingURL=IdentifySchema.d.ts.map