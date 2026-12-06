"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeOfficial = void 0;
exports.deleteAnnouncementMessages = deleteAnnouncementMessages;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
// shared by the admin announcement routes; route files can't import each other, since the openapi generator files
// every route a module registers under whichever route file loaded it first
const CHUNK = 500;
/** Deletes announcement dms for everyone, with their attachment files. */
async function deleteAnnouncementMessages(messages) {
    for (let i = 0; i < messages.length; i += CHUNK) {
        const chunk = messages.slice(i, i + CHUNK);
        await database_1.Message.delete({ id: (0, typeorm_1.In)(chunk.map((m) => m.id)) });
        for (const message of chunk)
            await (0, util_1.emitEvent)({
                event: "MESSAGE_DELETE",
                channel_id: message.channel_id,
                data: { id: message.id, channel_id: message.channel_id },
            });
    }
}
const serializeOfficial = (official) => ({
    id: official.id,
    username: official.username,
    discriminator: official.discriminator,
    global_name: official.global_name,
    avatar: official.avatar ?? null,
});
exports.serializeOfficial = serializeOfficial;
//# sourceMappingURL=announcements.js.map