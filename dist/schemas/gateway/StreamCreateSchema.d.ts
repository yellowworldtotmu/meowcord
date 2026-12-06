export interface StreamCreateSchema {
    type: "guild" | "call";
    channel_id: string;
    guild_id?: string;
    preferred_region?: string;
}
export declare const StreamCreateSchema: {
    type: StringConstructor;
    channel_id: StringConstructor;
    $guild_id: StringConstructor;
    $preferred_region: StringConstructor;
};
//# sourceMappingURL=StreamCreateSchema.d.ts.map