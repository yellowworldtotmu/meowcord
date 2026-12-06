"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StageInstances = void 0;
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util/util");
const StageInstance_1 = require("../entities/StageInstance");
const VoiceState_1 = require("../entities/VoiceState");
const ScheduledEvents_1 = require("./ScheduledEvents");
class StageInstances {
    static emptyTimeout = 5 * 60 * 1000;
    static emptyTimers = new Map();
    static get(channelId) {
        return StageInstance_1.StageInstance.findOne({ where: { channel_id: channelId } });
    }
    static async create(guildId, channelId, topic, privacyLevel = 2, scheduledEventId = null, notifyHostId = null) {
        const instance = await StageInstance_1.StageInstance.create({
            guild_id: guildId,
            channel_id: channelId,
            topic,
            privacy_level: privacyLevel,
            guild_scheduled_event_id: scheduledEventId,
        }).save();
        await (0, util_1.emitEvent)({ event: "STAGE_INSTANCE_CREATE", guild_id: guildId, data: instance.toJSON() });
        if (notifyHostId)
            await (0, util_1.emitEvent)({
                event: "STAGE_INSTANCE_UPDATE",
                guild_id: guildId,
                data: { ...instance.toJSON(), host_id: notifyHostId, send_start_notification: true },
            });
        await ScheduledEvents_1.ScheduledEvents.stageStarted(scheduledEventId, guildId, instance.id);
        await StageInstances.speakersChanged(channelId);
        return instance.toJSON();
    }
    static async speakersChanged(channelId) {
        if (!(await StageInstances.get(channelId)))
            return StageInstances.cancelEmptyTimer(channelId);
        if (await VoiceState_1.VoiceState.exists({
            where: { channel_id: channelId, suppress: false, request_to_speak_timestamp: (0, typeorm_1.IsNull)() },
        }))
            return StageInstances.cancelEmptyTimer(channelId);
        if (StageInstances.emptyTimers.has(channelId))
            return;
        const timer = setTimeout(() => {
            StageInstances.emptyTimers.delete(channelId);
            VoiceState_1.VoiceState.exists({
                where: { channel_id: channelId, suppress: false, request_to_speak_timestamp: (0, typeorm_1.IsNull)() },
            })
                .then((hasSpeakers) => (hasSpeakers ? undefined : StageInstances.delete(channelId)))
                .catch((e) => console.error("[StageInstances] Error ending stage without speakers:", e));
        }, StageInstances.emptyTimeout);
        timer.unref?.();
        StageInstances.emptyTimers.set(channelId, timer);
    }
    static cancelEmptyTimer(channelId) {
        clearTimeout(StageInstances.emptyTimers.get(channelId));
        StageInstances.emptyTimers.delete(channelId);
    }
    static async update(channelId, changes) {
        const instance = await StageInstances.get(channelId);
        if (!instance)
            return undefined;
        Object.assign(instance, changes);
        await instance.save();
        await (0, util_1.emitEvent)({
            event: "STAGE_INSTANCE_UPDATE",
            guild_id: instance.guild_id,
            data: instance.toJSON(),
        });
        return instance.toJSON();
    }
    static async delete(channelId) {
        const instance = await StageInstances.get(channelId);
        StageInstances.cancelEmptyTimer(channelId);
        if (!instance)
            return;
        await StageInstance_1.StageInstance.delete({ id: instance.id });
        await (0, util_1.emitEvent)({
            event: "STAGE_INSTANCE_DELETE",
            guild_id: instance.guild_id,
            data: instance.toJSON(),
        });
        await ScheduledEvents_1.ScheduledEvents.channelEnded(channelId);
    }
    static async clear() {
        await StageInstance_1.StageInstance.createQueryBuilder().delete().execute();
    }
}
exports.StageInstances = StageInstances;
//# sourceMappingURL=StageInstances.js.map