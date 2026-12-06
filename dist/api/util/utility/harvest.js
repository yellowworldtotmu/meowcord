"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.harvestPath = exports.HarvestStatus = exports.HARVEST_BACKENDS = exports.HARVEST_STALE_MS = void 0;
exports.downloadUrl = downloadUrl;
exports.getHarvest = getHarvest;
exports.createHarvest = createHarvest;
const tslib_1 = require("tslib");
const node_zlib_1 = tslib_1.__importDefault(require("node:zlib"));
const typeorm_1 = require("typeorm");
const Storage_1 = require("@spacebar/cdn/util/Storage");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const mfa_1 = require("./mfa");
exports.HARVEST_STALE_MS = 60 * 60 * 1000;
exports.HARVEST_BACKENDS = ["Account", "Analytics", "Activities", "Messages", "Servers", "Zendesk"];
var HarvestStatus;
(function (HarvestStatus) {
    HarvestStatus[HarvestStatus["QUEUED"] = 0] = "QUEUED";
    HarvestStatus[HarvestStatus["RUNNING"] = 1] = "RUNNING";
    HarvestStatus[HarvestStatus["FAILED"] = 2] = "FAILED";
    HarvestStatus[HarvestStatus["COMPLETED"] = 3] = "COMPLETED";
})(HarvestStatus || (exports.HarvestStatus = HarvestStatus = {}));
class ZipWriter {
    time;
    date;
    chunks = [];
    central = [];
    offset = 0;
    constructor(now = new Date()) {
        this.time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
        this.date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    }
    add(name, content) {
        const data = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
        const compressed = node_zlib_1.default.deflateRawSync(data);
        const fileName = Buffer.from(name, "utf8");
        const crc = node_zlib_1.default.crc32(data);
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(0x0800, 6);
        local.writeUInt16LE(8, 8);
        local.writeUInt16LE(this.time, 10);
        local.writeUInt16LE(this.date, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(compressed.length, 18);
        local.writeUInt32LE(data.length, 22);
        local.writeUInt16LE(fileName.length, 26);
        const entry = Buffer.alloc(46);
        entry.writeUInt32LE(0x02014b50, 0);
        entry.writeUInt16LE(20, 4);
        entry.writeUInt16LE(20, 6);
        entry.writeUInt16LE(0x0800, 8);
        entry.writeUInt16LE(8, 10);
        entry.writeUInt16LE(this.time, 12);
        entry.writeUInt16LE(this.date, 14);
        entry.writeUInt32LE(crc, 16);
        entry.writeUInt32LE(compressed.length, 20);
        entry.writeUInt32LE(data.length, 24);
        entry.writeUInt16LE(fileName.length, 28);
        entry.writeUInt32LE(this.offset, 42);
        this.central.push(entry, fileName);
        this.chunks.push(local, fileName, compressed);
        this.offset += local.length + fileName.length + compressed.length;
    }
    finish() {
        const directory = Buffer.concat(this.central);
        const end = Buffer.alloc(22);
        end.writeUInt32LE(0x06054b50, 0);
        end.writeUInt16LE(this.central.length / 2, 8);
        end.writeUInt16LE(this.central.length / 2, 10);
        end.writeUInt32LE(directory.length, 12);
        end.writeUInt32LE(this.offset, 16);
        return Buffer.concat([...this.chunks, directory, end]);
    }
}
const json = (value) => JSON.stringify(value, null, 4);
const harvestPath = (user_id, harvest_id) => `harvests/${user_id}/${harvest_id}.zip`;
exports.harvestPath = harvestPath;
function downloadUrl(user_id, harvest_id) {
    const token = (0, mfa_1.signTicket)({ typ: "harvest", uid: user_id, hid: harvest_id }, 14 * 24 * 3600);
    return `${util_1.Config.get().api.endpointPublic?.replace(/\/+$/, "")}/data-packages/${token}`;
}
async function buildPackage(user_id, backends) {
    const zip = new ZipWriter();
    const { instanceName } = util_1.Config.get().general;
    zip.add("README.txt", `This is your ${instanceName} data package.\n\nAccount/user.json has your account, settings, connections and relationships.\nServers/index.json lists the servers you are in, with details in Servers/<id>/guild.json.\nMessages/index.json lists every channel you sent messages in, and Messages/c<id>/messages.json has those messages.\n`);
    if (backends.includes("Account")) {
        const user = await database_1.User.findOneOrFail({
            where: { id: user_id },
            select: Object.fromEntries([...schemas_1.PrivateUserProjection, "created_at"].map((x) => [x, true])),
            relations: { settings: true },
        });
        const [connections, relationships, protos] = await Promise.all([
            database_1.ConnectedAccount.find({ where: { user_id } }),
            database_1.Relationship.find({ where: { from_id: user_id }, relations: { to: true } }),
            database_1.UserSettingsProtos.getOrDefault(user_id),
        ]);
        zip.add("Account/user.json", json({
            ...user.toPrivateUser(),
            created_at: user.created_at,
            settings: (user.settings ?? new database_1.UserSettings()).toLegacy(protos.userSettings),
            connections: connections.map((x) => ({ type: x.type, id: x.external_id, name: x.name })),
            relationships: relationships.map((x) => ({
                id: x.to_id,
                type: x.type,
                nickname: x.nickname ?? null,
                user: x.to?.toPublicUser(),
            })),
        }));
    }
    if (backends.includes("Servers")) {
        const members = await database_1.Member.find({
            where: { id: user_id },
            select: { guild_id: true, nick: true, joined_at: true },
        });
        const guilds = members.length
            ? await database_1.Guild.find({
                where: { id: (0, typeorm_1.In)(members.map((x) => x.guild_id)) },
                select: { id: true, name: true, owner_id: true },
            })
            : [];
        zip.add("Servers/index.json", json(Object.fromEntries(guilds.map((x) => [x.id, x.name]))));
        for (const guild of guilds) {
            const member = members.find((x) => x.guild_id === guild.id);
            zip.add(`Servers/${guild.id}/guild.json`, json({
                id: guild.id,
                name: guild.name,
                owner: guild.owner_id === user_id,
                nick: member?.nick ?? null,
                joined_at: member?.joined_at,
            }));
        }
    }
    if (backends.includes("Messages")) {
        const byChannel = new Map();
        let before;
        for (;;) {
            const batch = await database_1.Message.find({
                where: { author_id: user_id, ...(before ? { id: (0, typeorm_1.LessThan)(before) } : {}) },
                select: { id: true, channel_id: true, content: true, timestamp: true },
                relations: { attachments: true },
                order: { id: "DESC" },
                take: 1000,
            });
            if (!batch.length)
                break;
            for (const message of batch) {
                const list = byChannel.get(message.channel_id) ?? [];
                list.push({
                    ID: message.id,
                    Timestamp: message.timestamp.toISOString(),
                    Contents: message.content ?? "",
                    Attachments: (message.attachments ?? []).map((x) => x.toJSON().url).join(" "),
                });
                byChannel.set(message.channel_id, list);
            }
            before = batch[batch.length - 1].id;
        }
        const channels = byChannel.size
            ? await database_1.Channel.find({
                where: { id: (0, typeorm_1.In)([...byChannel.keys()]) },
                select: { id: true, name: true, type: true, guild_id: true },
                relations: { guild: true, recipients: { user: true } },
            })
            : [];
        const index = {};
        for (const [channel_id, messages] of byChannel) {
            const channel = channels.find((x) => x.id === channel_id);
            const recipients = channel?.recipients?.filter((x) => x.user_id !== user_id).map((x) => x.user?.username) ?? [];
            index[channel_id] = channel?.guild
                ? `${channel.name} in ${channel.guild.name}`
                : recipients.length
                    ? `Direct Message with ${recipients.join(", ")}`
                    : (channel?.name ?? null);
            zip.add(`Messages/c${channel_id}/channel.json`, json({
                id: channel_id,
                type: channel?.type,
                name: channel?.name,
                guild: channel?.guild ? { id: channel.guild.id, name: channel.guild.name } : undefined,
            }));
            zip.add(`Messages/c${channel_id}/messages.json`, json(messages.reverse()));
        }
        zip.add("Messages/index.json", json(index));
    }
    return zip.finish();
}
async function getHarvest(user_id) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, account_preferences: true },
    });
    return user.account_preferences?.harvest ?? null;
}
async function createHarvest(user_id, requested) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, email: true, username: true },
    });
    const valid = Array.isArray(requested) ? requested.filter((x) => exports.HARVEST_BACKENDS.includes(x)) : [];
    const backends = valid.length ? valid : exports.HARVEST_BACKENDS;
    let previous = await getHarvest(user_id);
    const now = new Date().toISOString();
    const harvest = {
        harvest_id: util_1.Snowflake.generate(),
        user_id,
        email: user.email ?? "",
        state: "INCOMPLETE",
        status: HarvestStatus.QUEUED,
        created_at: now,
        completed_at: null,
        polled_at: null,
        updated_at: now,
        backends: Object.fromEntries(backends.map((x) => [x.toLowerCase(), "INITIAL"])),
        shadow_run: false,
        harvest_metadata: {
            user_is_staff: false,
            sla_email_sent: false,
            bypass_cooldown: false,
            is_provisional: false,
        },
    };
    const pending_since = new Date(Date.now() - exports.HARVEST_STALE_MS).toISOString();
    for (let attempt = 1; !(await database_1.User.setHarvest(user_id, harvest, { pending_since, previous_id: previous?.harvest_id ?? null })); attempt++) {
        const latest = await getHarvest(user_id);
        if (attempt >= 5 || latest?.harvest_id === previous?.harvest_id)
            return null;
        previous = latest;
    }
    (0, util_1.trackBackground)(new Promise((resolve) => setImmediate(resolve)).then(async () => {
        try {
            const data = await buildPackage(user_id, backends);
            await Storage_1.storage.set((0, exports.harvestPath)(user_id, harvest.harvest_id), data, `user:${user_id}`);
            const done = new Date().toISOString();
            const finished = {
                ...harvest,
                state: "DELIVERED",
                status: HarvestStatus.COMPLETED,
                completed_at: done,
                updated_at: done,
                backends: Object.fromEntries(Object.keys(harvest.backends).map((x) => [x, "EXTRACTED"])),
            };
            const replaced = await database_1.User.setHarvest(user_id, finished, { harvest_id: harvest.harvest_id });
            const unused = replaced ? previous?.harvest_id : harvest.harvest_id;
            if (unused)
                await Storage_1.storage
                    .delete((0, exports.harvestPath)(user_id, unused))
                    .catch((error) => console.error(`[Harvest] Couldn't delete data package ${unused} of user ${user_id}`, error));
            if (!replaced)
                return;
            if (!util_1.Email.transporter || !user.email)
                return console.log(`[Harvest] Data package ${harvest.harvest_id} for user ${user_id} is ready; email delivery is unavailable`);
            const url = downloadUrl(user_id, harvest.harvest_id);
            const { instanceName } = util_1.Config.get().general;
            await util_1.Email.transporter.sendMail({
                from: util_1.Config.get().email.senderAddress || util_1.Config.get().general.correspondenceEmail || "noreply@localhost",
                to: user.email,
                subject: `Your ${instanceName} data package is ready`,
                text: `Hey ${user.username},\n\nYour data package is ready. Download it here within 14 days: ${url}`,
                html: `<p>Hey ${(0, util_1.escapeHtml)(user.username)},</p><p>Your data package is ready. <a href="${(0, util_1.escapeHtml)(url)}">Download it here</a> within 14 days.</p>`,
            });
        }
        catch {
            console.error(`[Harvest] Failed to build or deliver data package for user ${user_id}`);
            await database_1.User.setHarvest(user_id, { ...harvest, state: "FAILED", status: HarvestStatus.FAILED, updated_at: new Date().toISOString() }, { harvest_id: harvest.harvest_id }).catch(() => undefined);
        }
    }));
    return harvest;
}
//# sourceMappingURL=harvest.js.map