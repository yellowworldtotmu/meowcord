"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScheduledEvents = void 0;
const typeorm_1 = require("typeorm");
const ProcessLifecycle_1 = require("../../util/util/ProcessLifecycle");
const util_1 = require("@spacebar/util/util");
const GuildScheduledEvent_1 = require("../entities/GuildScheduledEvent");
const DAY = 86_400_000;
const SWEEP_BATCH = 100;
const SWEEP_BATCHES = 10;
const weekday = (date) => (date.getUTCDay() + 6) % 7;
const nthWeekdayOfMonth = (year, month, n, day, template) => {
    const first = new Date(Date.UTC(year, month, 1, template.getUTCHours(), template.getUTCMinutes(), template.getUTCSeconds()));
    const offset = (day - weekday(first) + 7) % 7;
    const result = new Date(first.getTime() + (offset + (n - 1) * 7) * DAY);
    return result.getUTCMonth() === month ? result : null;
};
const step = (from, rule) => {
    const interval = Math.max(1, rule.interval ?? 1);
    switch (rule.frequency) {
        case 0: {
            const next = new Date(from);
            next.setUTCFullYear(next.getUTCFullYear() + interval);
            return next;
        }
        case 1: {
            const nth = rule.by_n_weekday?.[0];
            for (let months = interval; months <= interval * 24; months += interval) {
                const target = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months, 1));
                if (!nth) {
                    const next = new Date(from);
                    next.setUTCFullYear(target.getUTCFullYear(), target.getUTCMonth(), from.getUTCDate());
                    if (next.getUTCMonth() === target.getUTCMonth())
                        return next;
                    continue;
                }
                const next = nthWeekdayOfMonth(target.getUTCFullYear(), target.getUTCMonth(), nth.n, nth.day, from);
                if (next)
                    return next;
            }
            return null;
        }
        case 2:
            return new Date(from.getTime() + 7 * interval * DAY);
        case 3: {
            const days = rule.by_weekday?.length ? new Set(rule.by_weekday) : null;
            const first = new Date(from.getTime() + interval * DAY);
            if (!days)
                return first;
            for (let offset = 0; offset < 7; offset++) {
                const next = new Date(first.getTime() + offset * DAY);
                if (days.has(weekday(next)))
                    return next;
            }
            return null;
        }
        default:
            return null;
    }
};
class ScheduledEvents {
    static sweeper;
    static sweeping;
    static stopping = false;
    static async userCounts(eventIds) {
        if (!eventIds.length)
            return new Map();
        const rows = await GuildScheduledEvent_1.GuildScheduledEventUser.createQueryBuilder("u")
            .select("u.guild_scheduled_event_id", "id")
            .addSelect("COUNT(*)", "count")
            .where({
            guild_scheduled_event_id: (0, typeorm_1.In)(eventIds),
            guild_scheduled_event_exception_id: (0, typeorm_1.IsNull)(),
            response: 1,
        })
            .groupBy("u.guild_scheduled_event_id")
            .getRawMany();
        return new Map(rows.map((row) => [String(row.id), Number(row.count)]));
    }
    static async serialize(event) {
        const counts = await ScheduledEvents.userCounts([event.id]);
        return event.toJSON(counts.get(event.id) ?? 0);
    }
    static async forGuilds(guildIds) {
        if (!guildIds.length)
            return [];
        return GuildScheduledEvent_1.GuildScheduledEvent.find({
            where: {
                guild_id: (0, typeorm_1.In)(guildIds),
                status: (0, typeorm_1.In)([GuildScheduledEvent_1.GuildScheduledEventStatus.SCHEDULED, GuildScheduledEvent_1.GuildScheduledEventStatus.ACTIVE]),
            },
            relations: { creator: true },
            order: { scheduled_start_time: "ASC" },
        });
    }
    static async publish(event, type) {
        const data = await ScheduledEvents.serialize(event);
        await (0, util_1.emitEvent)({ event: type, guild_id: event.guild_id, data });
        return data;
    }
    static async setStatus(event, status, changes = {}) {
        const current = { id: event.id, status: event.status, scheduled_start_time: event.scheduled_start_time };
        const written = { ...changes, status };
        if (status === GuildScheduledEvent_1.GuildScheduledEventStatus.COMPLETED && event.recurrence_rule) {
            const rescheduled = ScheduledEvents.nextOccurrence(event);
            if (rescheduled)
                Object.assign(written, rescheduled, {
                    status: GuildScheduledEvent_1.GuildScheduledEventStatus.SCHEDULED,
                    entity_id: null,
                });
        }
        const { affected } = await GuildScheduledEvent_1.GuildScheduledEvent.update(current, written);
        if (!affected) {
            const latest = await GuildScheduledEvent_1.GuildScheduledEvent.findOne({ where: { id: event.id }, relations: { creator: true } });
            return ScheduledEvents.serialize(latest ?? event);
        }
        Object.assign(event, written);
        return ScheduledEvents.publish(event, "GUILD_SCHEDULED_EVENT_UPDATE");
    }
    static nextOccurrence(event) {
        const rule = event.recurrence_rule;
        if (!rule)
            return null;
        const start = new Date(event.scheduled_start_time);
        const duration = event.scheduled_end_time ? new Date(event.scheduled_end_time).getTime() - start.getTime() : null;
        const end = rule.end ? new Date(rule.end).getTime() : Infinity;
        const canceled = new Set(event.exceptions.filter((e) => e.is_canceled).map((e) => new Date(e.original_scheduled_start_time).getTime()));
        let next = start;
        for (let i = 0; i < 1000 && next; i++) {
            next = step(next, rule);
            if (!next || next.getTime() > end)
                return null;
            if (next.getTime() > Date.now() && !canceled.has(next.getTime()))
                break;
        }
        if (!next)
            return null;
        return {
            scheduled_start_time: next,
            scheduled_end_time: duration !== null ? new Date(next.getTime() + duration) : null,
        };
    }
    static async stageStarted(eventId, guildId, stageInstanceId) {
        if (!eventId)
            return;
        const event = await GuildScheduledEvent_1.GuildScheduledEvent.findOne({
            where: { id: eventId, guild_id: guildId },
            relations: { creator: true },
        });
        if (!event || event.status !== GuildScheduledEvent_1.GuildScheduledEventStatus.SCHEDULED)
            return;
        await ScheduledEvents.setStatus(event, GuildScheduledEvent_1.GuildScheduledEventStatus.ACTIVE, {
            entity_id: stageInstanceId,
        });
    }
    static async channelEnded(channelId) {
        const events = await GuildScheduledEvent_1.GuildScheduledEvent.find({
            where: {
                channel_id: channelId,
                status: GuildScheduledEvent_1.GuildScheduledEventStatus.ACTIVE,
                entity_type: (0, typeorm_1.Not)(GuildScheduledEvent_1.GuildScheduledEventEntityType.EXTERNAL),
            },
            relations: { creator: true },
        });
        for (const event of events)
            await ScheduledEvents.setStatus(event, GuildScheduledEvent_1.GuildScheduledEventStatus.COMPLETED);
    }
    static sweep() {
        if (this.sweeping)
            return this.sweeping;
        if (this.stopping)
            return Promise.resolve();
        this.sweeping = this.sweepOnce().finally(() => {
            this.sweeping = undefined;
        });
        return this.sweeping;
    }
    static async sweepOnce() {
        const now = new Date();
        for (let batch = 0; batch < SWEEP_BATCHES; batch++) {
            const starting = await GuildScheduledEvent_1.GuildScheduledEvent.find({
                where: [
                    {
                        status: GuildScheduledEvent_1.GuildScheduledEventStatus.SCHEDULED,
                        entity_type: GuildScheduledEvent_1.GuildScheduledEventEntityType.EXTERNAL,
                        scheduled_start_time: (0, typeorm_1.LessThanOrEqual)(now),
                    },
                    {
                        status: GuildScheduledEvent_1.GuildScheduledEventStatus.SCHEDULED,
                        auto_start: true,
                        scheduled_start_time: (0, typeorm_1.LessThanOrEqual)(now),
                    },
                ],
                relations: { creator: true },
                order: { scheduled_start_time: "ASC", id: "ASC" },
                take: SWEEP_BATCH,
            });
            for (const event of starting) {
                if (this.stopping)
                    return;
                await ScheduledEvents.setStatus(event, GuildScheduledEvent_1.GuildScheduledEventStatus.ACTIVE);
            }
            if (starting.length < SWEEP_BATCH)
                break;
        }
        for (let batch = 0; batch < SWEEP_BATCHES; batch++) {
            if (this.stopping)
                return;
            const ending = await GuildScheduledEvent_1.GuildScheduledEvent.find({
                where: {
                    status: GuildScheduledEvent_1.GuildScheduledEventStatus.ACTIVE,
                    entity_type: GuildScheduledEvent_1.GuildScheduledEventEntityType.EXTERNAL,
                    scheduled_end_time: (0, typeorm_1.LessThanOrEqual)(now),
                },
                relations: { creator: true },
                order: { scheduled_end_time: "ASC", id: "ASC" },
                take: SWEEP_BATCH,
            });
            for (const event of ending) {
                if (this.stopping)
                    return;
                await ScheduledEvents.setStatus(event, GuildScheduledEvent_1.GuildScheduledEventStatus.COMPLETED);
            }
            if (ending.length < SWEEP_BATCH)
                break;
        }
    }
    static startSweeper(intervalMs = 30_000) {
        if (this.sweeper || this.stopping)
            return;
        this.sweeper = setInterval(() => void this.sweep().catch((error) => console.error("[ScheduledEvents] sweep failed", error)), intervalMs).unref();
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
            this.stopping = true;
            clearInterval(this.sweeper);
            await Promise.allSettled(this.sweeping ? [this.sweeping] : []);
        });
    }
}
exports.ScheduledEvents = ScheduledEvents;
//# sourceMappingURL=ScheduledEvents.js.map