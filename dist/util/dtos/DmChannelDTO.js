"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DmChannelDTO = void 0;
const typeorm_1 = require("typeorm");
const entities_1 = require("../../database/entities");
const schemas_1 = require("@spacebar/schemas");
class DmChannelDTO {
    e2ee_enabled_at;
    flags;
    icon;
    id;
    last_message_id;
    name;
    origin_channel_id;
    owner_id;
    recipients;
    type;
    static async from(channel, excluded_recipients = [], origin_channel_id, knownUsers) {
        const obj = new DmChannelDTO();
        obj.e2ee_enabled_at = channel.e2ee_enabled_at?.toISOString() ?? null;
        obj.flags = channel.flags ?? 0;
        obj.icon = channel.icon || null;
        obj.id = channel.id;
        obj.last_message_id = channel.last_message_id || null;
        obj.name = channel.name || null;
        obj.origin_channel_id = origin_channel_id || null;
        obj.owner_id = channel.owner_id;
        obj.type = channel.type;
        const ids = channel.recipients?.map((r) => r.user_id).filter((id) => !excluded_recipients.includes(id)) ?? [];
        const byId = knownUsers ?? new Map((ids.length ? await DmChannelDTO.users(ids) : []).map((u) => [u.id, u]));
        obj.recipients = ids.flatMap((id) => byId.get(id)?.toPublicUser() ?? []);
        return obj;
    }
    static users(ids) {
        return entities_1.User.find({
            where: { id: (0, typeorm_1.In)(ids) },
            select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])),
        });
    }
    excludedRecipients(excluded_recipients) {
        return {
            ...this,
            recipients: this.recipients.filter((r) => !excluded_recipients.includes(r.id)),
        };
    }
}
exports.DmChannelDTO = DmChannelDTO;
//# sourceMappingURL=DmChannelDTO.js.map