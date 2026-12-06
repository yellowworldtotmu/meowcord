"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onRequestSoundboardSounds = onRequestSoundboardSounds;
const typeorm_1 = require("typeorm");
const gateway_1 = require("@spacebar/gateway");
const database_1 = require("@spacebar/database");
async function onRequestSoundboardSounds({ d }) {
    const requested = Array.isArray(d?.guild_ids) ? d.guild_ids.filter((id) => typeof id === "string").slice(0, 200) : [];
    if (!requested.length)
        return;
    const members = await database_1.Member.find({
        where: { id: this.user_id, guild_id: (0, typeorm_1.In)(requested) },
        select: { guild_id: true },
    });
    const guild_ids = members.map((m) => m.guild_id);
    const sounds = guild_ids.length
        ? await database_1.SoundboardSound.find({
            where: { guild_id: (0, typeorm_1.In)(guild_ids) },
            relations: { user: true },
            order: { id: "ASC" },
        })
        : [];
    for (const guild_id of guild_ids) {
        await (0, gateway_1.Send)(this, {
            op: gateway_1.OPCODES.Dispatch,
            t: "SOUNDBOARD_SOUNDS",
            s: this.sequence++,
            d: {
                guild_id,
                soundboard_sounds: sounds.filter((sound) => sound.guild_id === guild_id).map((sound) => sound.toJSON()),
            },
        });
    }
}
//# sourceMappingURL=RequestSoundboardSounds.js.map