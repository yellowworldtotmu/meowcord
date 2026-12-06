export interface RequestGuildMembersSchema {
    guild_id: string | [string];
    query?: string;
    limit?: number;
    presences?: boolean;
    user_ids?: string | string[];
    nonce?: string;
}
export declare const RequestGuildMembersSchema: {
    guild_id: string | string[];
    $query: StringConstructor;
    $limit: NumberConstructor;
    $presences: BooleanConstructor;
    $user_ids: string | string[];
    $nonce: StringConstructor;
};
//# sourceMappingURL=RequestGuildMembersSchema.d.ts.map