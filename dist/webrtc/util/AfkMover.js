"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AfkMover = void 0;
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const VoiceSessions_1 = require("./VoiceSessions");
const CHECK_INTERVAL = 15_000;
class AfkMover {
    static timer;
    static start() {
        AfkMover.timer ??= setInterval(() => AfkMover.check().catch((error) => console.error("[WebRTC] AFK check failed", error)), CHECK_INTERVAL);
    }
    static stop() {
        clearInterval(AfkMover.timer);
        AfkMover.timer = undefined;
    }
    static async check() {
        const now = Date.now();
        const candidates = VoiceSessions_1.VoiceSessions.all().filter((socket) => socket.type === "guild-voice" && !socket.sessionEnded && !socket.resumedBy && !socket.speaking && !socket.webRtcClient?.isProducingVideo());
        if (!candidates.length)
            return;
        const guildIds = [...new Set(candidates.map((socket) => socket.server_id))];
        const guilds = await database_1.Guild.find({
            where: { id: (0, typeorm_1.In)(guildIds) },
            select: { id: true, afk_channel_id: true, afk_timeout: true },
        });
        const settings = new Map(guilds.map((guild) => [guild.id, guild]));
        for (const socket of candidates) {
            const guild = settings.get(socket.server_id);
            if (!guild?.afk_channel_id || !guild.afk_timeout || socket.channel_id === guild.afk_channel_id)
                continue;
            if (now - (socket.lastActivity ?? now) < guild.afk_timeout * 1000)
                continue;
            socket.lastActivity = now;
            console.log(`[WebRTC] moving ${socket.user_id} to the AFK channel of ${guild.id} after ${guild.afk_timeout}s without speaking`);
            await database_1.VoiceChannels.move(guild.id, socket.user_id, guild.afk_channel_id);
        }
    }
}
exports.AfkMover = AfkMover;
//# sourceMappingURL=AfkMover.js.map