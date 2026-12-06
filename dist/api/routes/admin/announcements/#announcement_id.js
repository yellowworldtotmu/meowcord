"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const announcementDelivery_1 = require("@spacebar/api/util/utility/announcementDelivery");
const router = (0, express_1.Router)({ mergeParams: true });
// announcements sent before their dms were recorded: the official account's messages with the same text (plain, or the
// embed they used to be), sent within a day of it
async function untrackedMessages(announcement) {
    const official = await (0, util_2.getSystemAccount)("official");
    const since = Number(announcement.created_at) - 60_000;
    const range = (ms) => ((BigInt(ms) - BigInt(util_1.Snowflake.EPOCH)) << 22n).toString();
    return database_1.Message.createQueryBuilder("m")
        .select(["m.id", "m.channel_id"])
        .where("m.author_id = :author", { author: official.id })
        .andWhere("m.id BETWEEN :from AND :to", {
        from: range(since),
        to: range(since + 24 * 60 * 60_000),
    })
        .andWhere(`(m.content = :body OR (m.embeds -> 0 ->> 'description' = :body AND COALESCE(m.embeds -> 0 ->> 'title', '') = :title))`, {
        body: announcement.body,
        title: announcement.title ?? "",
    })
        .getMany();
}
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete an announcement and take back every dm it was sent as, with their attachments",
    responses: { 204: {} },
}), async (req, res) => {
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new Error("Database unavailable");
    const { announcement, messages } = await database.transaction(async (manager) => {
        const announcement = await manager.getRepository(database_1.Announcement).findOneOrFail({
            where: { id: req.params.announcement_id },
            lock: { mode: "pessimistic_write" },
        });
        const tracked = await manager.getRepository(database_1.AnnouncementMessage).find({ where: { announcement_id: announcement.id } });
        const messages = tracked.length
            ? tracked.map((m) => ({ id: m.message_id, channel_id: m.channel_id }))
            : announcement.durable
                ? []
                : await untrackedMessages(announcement);
        await manager.getRepository(database_1.Announcement).delete({ id: announcement.id });
        return { announcement, messages };
    });
    await (0, announcementDelivery_1.removeAnnouncementSpool)(announcement.id);
    (0, util_1.trackBackground)((0, util_2.deleteAnnouncementMessages)(messages)
        .then(() => console.log(`[Announcement] User ${req.user_id} deleted announcement ${announcement.id} and its ${messages.length} messages`))
        .catch((e) => console.error(`[Announcement] couldn't delete the messages of ${announcement.id}`, e)));
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#announcement_id.js.map