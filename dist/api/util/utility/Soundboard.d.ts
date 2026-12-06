import { MessageSoundboardSound } from "@spacebar/schemas";
export declare const DEFAULT_SOUNDBOARD_SOUNDS: {
    name: string;
    sound_id: string;
    emoji_name: string;
    volume: number;
    emoji_id: null;
    user_id: string;
    available: boolean;
}[];
export declare function trackSoundboardPlay(guild_id: string, sound_id: string): void;
export declare function topSoundboardSounds(guild_id: string): {
    sound_id: string;
    sound_rank: number;
}[];
export declare function resolveSoundmoji(content?: string | null): Promise<MessageSoundboardSound[] | null>;
//# sourceMappingURL=Soundboard.d.ts.map