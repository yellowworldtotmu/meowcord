"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = require("node:timers/promises");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Voice server and SFU health" }), async (req, res) => {
    const [health, states] = await Promise.all([
        Promise.race([util_1.VoiceHealth.snapshot(), (0, promises_1.setTimeout)(3000, "timeout", { ref: false })]).catch((e) => e),
        database_1.VoiceState.find({
            where: { channel_id: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
            select: {
                user_id: true,
                channel_id: true,
                guild_id: true,
                self_video: true,
                self_stream: true,
            },
        }),
    ]);
    const { regions } = util_1.Config.get();
    res.json({
        in_process: health !== null,
        server: health === "timeout"
            ? {
                enabled: true,
                library: null,
                reason: "The voice server didn't answer within 3 seconds",
            }
            : health instanceof Error
                ? { enabled: true, library: null, reason: health.message }
                : health,
        voice_states: {
            users: states.length,
            channels: new Set(states.map((s) => s.channel_id)).size,
            dm_calls: new Set(states.filter((s) => !s.guild_id).map((s) => s.channel_id)).size,
            video: states.filter((s) => s.self_video).length,
            streams: states.filter((s) => s.self_stream).length,
        },
        regions: {
            default: regions.default,
            available: regions.available.map((r) => ({
                id: r.id,
                name: r.name,
                endpoint: r.endpoint,
                deprecated: !!r.deprecated,
            })),
        },
    });
});
exports.default = router;
//# sourceMappingURL=voice.js.map