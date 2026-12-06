"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SOUNDBOARD_SOUNDS = void 0;
exports.trackSoundboardPlay = trackSoundboardPlay;
exports.topSoundboardSounds = topSoundboardSounds;
exports.resolveSoundmoji = resolveSoundmoji;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
exports.DEFAULT_SOUNDBOARD_SOUNDS = [
    { name: "quack", sound_id: "1", emoji_name: "🦆" },
    { name: "airhorn", sound_id: "2", emoji_name: "🔊" },
    { name: "cricket", sound_id: "3", emoji_name: "🦗" },
    { name: "golf clap", sound_id: "4", emoji_name: "⛳" },
    { name: "sad horn", sound_id: "5", emoji_name: "🎺" },
    { name: "ba dum tss", sound_id: "7", emoji_name: "🥁" },
].map((sound) => ({ ...sound, volume: 1, emoji_id: null, user_id: "0", available: true }));
const plays = new Map();
function trackSoundboardPlay(guild_id, sound_id) {
    const guild = plays.get(guild_id) ?? new Map();
    guild.set(sound_id, (guild.get(sound_id) ?? 0) + 1);
    plays.set(guild_id, guild);
}
function topSoundboardSounds(guild_id) {
    return [...(plays.get(guild_id) ?? new Map()).entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([sound_id], i) => ({ sound_id, sound_rank: i + 1 }));
}
async function resolveSoundmoji(content) {
    const refs = [...new Map([...(content ?? "").matchAll(/<sound:(\d+):(\d+)>/g)].map(([, guild_id, sound_id]) => [sound_id, guild_id])).entries()].slice(0, 25);
    if (!refs.length)
        return null;
    const defaults = refs.filter(([, guild_id]) => guild_id === "0").map(([sound_id]) => exports.DEFAULT_SOUNDBOARD_SOUNDS.find((sound) => sound.sound_id === sound_id));
    const custom = refs.filter(([, guild_id]) => guild_id !== "0");
    const found = custom.length ? await database_1.SoundboardSound.find({ where: { id: (0, typeorm_1.In)(custom.map(([sound_id]) => sound_id)) } }) : [];
    const guildSounds = found.filter((sound) => sound.available && custom.some(([sound_id, guild_id]) => sound_id === sound.id && guild_id === sound.guild_id));
    const sounds = [
        ...defaults.filter((sound) => sound !== undefined).map((sound) => ({ ...sound, guild_id: "0", user_id: undefined })),
        ...guildSounds.map((sound) => ({
            ...sound.toJSON(),
            user: undefined,
            emoji_name: sound.emoji_name ?? null,
            emoji_id: sound.emoji_id ?? null,
        })),
    ];
    return sounds.length ? sounds : null;
}
//# sourceMappingURL=Soundboard.js.map