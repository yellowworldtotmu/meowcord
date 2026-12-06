import { Request } from "express";
import { Channel } from "@spacebar/database";
export declare function visibleChannels(guild_id: string, user_id: string, channels?: Channel[]): Promise<Channel[]>;
export declare function buildSnapshot(guild_id: string, user_id: string): Promise<{
    guild: {
        voice_states: import("@spacebar/schemas").PublicVoiceState[];
        channels: import("@spacebar/schemas").PublicChannel[];
        roles: import("@spacebar/database").Role[];
        emojis: any[];
        stickers: import("@spacebar/database").Sticker[];
        members: undefined;
        member_count: number | undefined;
    };
    members: import("@spacebar/schemas").PublicMember[];
    member: import("@spacebar/schemas").PublicMember;
}>;
export declare function hostJoin(req: Request, sender: string, body: Record<string, unknown>): Promise<{
    status: number;
    body: unknown;
}>;
export declare function hostSnapshot(sender: string, guildCanonical: string, actorCanonical: string): Promise<{
    guild: {
        voice_states: import("@spacebar/schemas").PublicVoiceState[];
        channels: import("@spacebar/schemas").PublicChannel[];
        roles: import("@spacebar/database").Role[];
        emojis: any[];
        stickers: import("@spacebar/database").Sticker[];
        members: undefined;
        member_count: number | undefined;
    };
    members: import("@spacebar/schemas").PublicMember[];
    member: import("@spacebar/schemas").PublicMember;
}>;
export declare function hostUser(where: {
    id?: string;
    username?: string;
}): Promise<{
    username: string;
    global_name: string | null;
    avatar: string | null;
    avatar_decoration_data: unknown;
    collectibles: unknown;
    banner: string | null;
    accent_color: number | null;
    pronouns: string | null;
    bio: string;
    public_flags: number;
    avatar_corner_radius: number | null;
    id: string;
    bot: boolean;
    discriminator: string;
    badges: import("@spacebar/util").WireBadge[];
}>;
//# sourceMappingURL=federationHost.d.ts.map