"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GoLiveStreams = exports.StreamPreviews = void 0;
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util/util");
const Stream_1 = require("../entities/Stream");
const StreamSession_1 = require("../entities/StreamSession");
exports.StreamPreviews = new Map();
const paused = new Set();
class GoLiveStreams {
    static key(stream) {
        const guildId = stream.channel?.guild_id;
        return guildId ? `guild:${guildId}:${stream.channel_id}:${stream.owner_id}` : `call:${stream.channel_id}:${stream.owner_id}`;
    }
    static region(stream) {
        return util_1.Config.get().regions.available.find((region) => region.endpoint === stream.endpoint)?.id ?? util_1.Config.get().regions.default;
    }
    static async viewers(stream) {
        const sessions = await StreamSession_1.StreamSession.find({
            where: { stream_id: stream.id, used: true, user_id: (0, typeorm_1.Not)(stream.owner_id) },
        });
        return [...new Set(sessions.map((session) => session.user_id))];
    }
    static async publishUpdate(streamId, pausedState) {
        const stream = await Stream_1.Stream.findOne({ where: { id: streamId }, relations: { channel: true } });
        if (!stream)
            return;
        if (pausedState !== undefined) {
            if (pausedState)
                paused.add(stream.id);
            else
                paused.delete(stream.id);
        }
        const viewerIds = await GoLiveStreams.viewers(stream);
        const data = {
            stream_key: GoLiveStreams.key(stream),
            region: GoLiveStreams.region(stream),
            viewer_ids: viewerIds,
            paused: paused.has(stream.id),
        };
        await Promise.all([stream.owner_id, ...viewerIds].map((userId) => (0, util_1.emitEvent)({ event: "STREAM_UPDATE", user_id: userId, data })));
    }
    static async end(ownerId, reason) {
        const streams = await Stream_1.Stream.find({
            where: { owner_id: ownerId },
            relations: { channel: true },
        });
        for (const stream of streams) {
            const streamKey = GoLiveStreams.key(stream);
            exports.StreamPreviews.delete(streamKey);
            paused.delete(stream.id);
            await stream.remove();
            const guildId = stream.channel?.guild_id;
            await (0, util_1.emitEvent)({
                event: "STREAM_DELETE",
                guild_id: guildId ?? undefined,
                channel_id: guildId ? undefined : stream.channel_id,
                data: { stream_key: streamKey, reason },
            });
        }
    }
}
exports.GoLiveStreams = GoLiveStreams;
//# sourceMappingURL=StreamPreviews.js.map