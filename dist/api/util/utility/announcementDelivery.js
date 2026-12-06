"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeAnnouncementSpool = exports.ANNOUNCEMENT_MAX_BYTES = void 0;
exports.writeAnnouncementSpool = writeAnnouncementSpool;
exports.announcementCounts = announcementCounts;
exports.deliverAnnouncement = deliverAnnouncement;
exports.runAnnouncementDeliveries = runAnnouncementDeliveries;
exports.startAnnouncementDeliveryWorker = startAnnouncementDeliveryWorker;
const tslib_1 = require("tslib");
const Sql_1 = require("@spacebar/database/Sql");
const node_fs_1 = require("node:fs");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const systemEncryption_1 = require("./systemEncryption");
const systemAccounts_1 = require("./systemAccounts");
const announcements_1 = require("./announcements");
exports.ANNOUNCEMENT_MAX_BYTES = 10 * 1024 * 1024;
const spoolDirectory = () => process.env.ANNOUNCEMENT_SPOOL_DIR || node_path_1.default.join(node_path_1.default.dirname(node_path_1.default.resolve(process.env.CONFIG_PATH || "config.json")), ".announcement-spool");
const spoolPath = (id) => {
    if (!/^\d{1,20}$/.test(id))
        throw new Error("Invalid announcement identifier");
    return node_path_1.default.join(spoolDirectory(), `${id}.bin`);
};
async function writeAnnouncementSpool(id, files) {
    if (!files.length)
        return;
    if (files.reduce((sum, file) => sum + file.buffer.length, 0) > exports.ANNOUNCEMENT_MAX_BYTES)
        throw new Error("Announcement attachments exceed the combined 10 MiB limit");
    await node_fs_1.promises.mkdir(spoolDirectory(), { recursive: true, mode: 0o700 });
    const stat = await node_fs_1.promises.lstat(spoolDirectory());
    if (!stat.isDirectory() || stat.isSymbolicLink() || stat.mode & 0o077)
        throw new Error("Announcement spool must be a private directory");
    const encrypted = (0, systemEncryption_1.encryptSystemFiles)(files);
    const payload = JSON.stringify(encrypted.map((file) => ({ ...file, buffer: file.buffer.toString("base64") })));
    const sealed = await (0, systemEncryption_1.sealSystemSpool)(await (0, systemAccounts_1.getSystemAccount)("official"), id, payload);
    const filename = spoolPath(id);
    const temporary = `${filename}.${(0, node_crypto_1.randomBytes)(12).toString("hex")}.tmp`;
    try {
        const file = await node_fs_1.promises.open(temporary, "wx", 0o600);
        try {
            await file.writeFile(sealed);
            await file.sync();
        }
        finally {
            await file.close();
        }
        await node_fs_1.promises.rename(temporary, filename);
        const directory = await node_fs_1.promises.open(spoolDirectory(), node_fs_1.constants.O_RDONLY);
        try {
            await directory.sync();
        }
        finally {
            await directory.close();
        }
    }
    finally {
        await node_fs_1.promises.unlink(temporary).catch(() => undefined);
    }
}
const removeAnnouncementSpool = (id) => node_fs_1.promises.unlink(spoolPath(id)).catch((error) => {
    if (error.code !== "ENOENT")
        throw error;
});
exports.removeAnnouncementSpool = removeAnnouncementSpool;
async function readAnnouncementSpool(id, expected) {
    let file;
    try {
        file = await node_fs_1.promises.open(spoolPath(id), node_fs_1.constants.O_RDONLY | node_fs_1.constants.O_NOFOLLOW | node_fs_1.constants.O_NONBLOCK);
    }
    catch (error) {
        if (error.code === "ENOENT" && !expected)
            return [];
        throw error;
    }
    try {
        const stat = await file.stat();
        if (!stat.isFile() || stat.mode & 0o077 || stat.size > exports.ANNOUNCEMENT_MAX_BYTES * 2)
            throw new Error("Invalid announcement spool");
        const payload = await (0, systemEncryption_1.openSystemSpool)(await (0, systemAccounts_1.getSystemAccount)("official"), id, await file.readFile());
        return JSON.parse(payload).map((value) => ({
            ...value,
            buffer: Buffer.from(value.buffer, "base64"),
        }));
    }
    finally {
        await file.close();
    }
}
async function announcementCounts(ids) {
    if (!ids.length)
        return {};
    const db = (0, database_1.getDatabase)();
    if (!db)
        throw new Error("Database unavailable");
    const rows = await db.query(`SELECT announcement_id, status, CAST(count(*) AS integer) AS count FROM announcement_deliveries WHERE ${(0, Sql_1.sqlArrayIncludes)("announcement_id", "$1")} GROUP BY announcement_id,status`, [ids]);
    const counts = {};
    for (const id of ids)
        counts[id] = { queued: 0, delivering: 0, delivered: 0, failed: 0 };
    for (const row of rows)
        counts[row.announcement_id][row.status] = row.count;
    return counts;
}
async function deliverAnnouncement(delivery) {
    const database = (0, database_1.getDatabase)();
    if (!database)
        return;
    const token = (0, node_crypto_1.randomUUID)();
    const [claimed] = await database.query((0, Sql_1.sqlReturning)(`UPDATE announcement_deliveries SET status='delivering', attempts=attempts+1,
        message_id=COALESCE(message_id,CAST($3 AS bigint)), lease_token=$4, next_retry_at=$5
        WHERE announcement_id=$1 AND user_id=$2 AND status IN ('queued','delivering') AND next_retry_at<=${(0, Sql_1.sqlNow)()} RETURNING *`), [delivery.announcement_id, delivery.user_id, util_1.Snowflake.generate(), token, new Date(Date.now() + 600_000)]);
    if (!claimed)
        return;
    const where = {
        announcement_id: claimed.announcement_id,
        user_id: claimed.user_id,
        lease_token: token,
    };
    const heartbeat = setInterval(() => {
        void database_1.AnnouncementDelivery.update(where, {
            next_retry_at: new Date(Date.now() + 600_000),
        }).catch(() => undefined);
    }, 30_000);
    heartbeat.unref();
    try {
        const announcement = await database_1.Announcement.findOne({ where: { id: claimed.announcement_id } });
        if (!announcement?.durable)
            return;
        const user = await database_1.User.findOne({
            where: { id: claimed.user_id, deleted: false, bot: false, system: false },
        });
        if (!user) {
            await database_1.AnnouncementDelivery.update(where, {
                status: "failed",
                last_error: "recipient_unavailable",
                lease_token: null,
            });
            return;
        }
        const message = await (0, systemAccounts_1.sendSystemDM)("official", user.id, {
            id: claimed.message_id,
            content: announcement.body,
            encryptedFiles: await readAnnouncementSpool(announcement.id, announcement.attachment_count),
        });
        try {
            await database.transaction(async (manager) => {
                const present = await manager.getRepository(database_1.Announcement).findOne({ where: { id: announcement.id }, lock: { mode: "pessimistic_read" } });
                if (!present)
                    throw new Error("Announcement deleted");
                await manager.getRepository(database_1.AnnouncementMessage).upsert({
                    announcement_id: announcement.id,
                    message_id: message.id,
                    channel_id: message.channel_id,
                }, ["message_id"]);
                await manager.getRepository(database_1.AnnouncementDelivery).update(where, { status: "delivered", last_error: null, lease_token: null });
            });
        }
        catch (error) {
            await (0, announcements_1.deleteAnnouncementMessages)([{ id: message.id, channel_id: message.channel_id }]);
            throw error;
        }
    }
    catch (error) {
        const preparing = error instanceof systemEncryption_1.SystemRecipientNotReady;
        const retry = preparing || claimed.attempts < 10;
        await database_1.AnnouncementDelivery.update(where, {
            status: retry ? "queued" : "failed",
            lease_token: null,
            last_error: preparing ? "encryption_not_ready" : "delivery_error",
            next_retry_at: new Date(Date.now() + (preparing ? 30_000 : Math.min(300_000, 5_000 * 2 ** Math.min(claimed.attempts - 1, 6)))),
        });
    }
    finally {
        clearInterval(heartbeat);
    }
}
let running;
let timer;
let stopping = false;
function runAnnouncementDeliveries() {
    if (running)
        return running;
    if (stopping)
        return Promise.resolve();
    running = (async () => {
        const database = (0, database_1.getDatabase)();
        if (!database)
            return;
        const rows = await database.query(`SELECT d.* FROM announcement_deliveries d JOIN announcements a ON a.id=d.announcement_id
            WHERE a.durable=true AND d.status IN ('queued','delivering') AND d.next_retry_at <= ${(0, Sql_1.sqlNow)()} ORDER BY d.next_retry_at,d.announcement_id,d.user_id LIMIT 16`);
        for (let index = 0; index < rows.length; index += 4) {
            if (stopping)
                break;
            await Promise.allSettled(rows.slice(index, index + 4).map(deliverAnnouncement));
        }
    })().finally(() => {
        running = undefined;
    });
    return running;
}
function startAnnouncementDeliveryWorker() {
    if (timer || stopping)
        return;
    const run = () => void runAnnouncementDeliveries().catch(() => console.error("[Announcement] Delivery worker unavailable; durable queue retained"));
    timer = setInterval(run, 5_000).unref();
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearInterval(timer);
        await Promise.allSettled(running ? [running] : []);
    });
    run();
}
//# sourceMappingURL=announcementDelivery.js.map