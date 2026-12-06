"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const multer_1 = tslib_1.__importDefault(require("multer"));
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const announcementDelivery_1 = require("@spacebar/api/util/utility/announcementDelivery");
const router = (0, express_1.Router)({ mergeParams: true });
const STAFF_RIGHTS_MASK = 1 + 4 + 128;
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Recent staff announcements and durable delivery counts",
}), async (req, res) => {
    const official = await (0, util_2.getSystemAccount)("official");
    const announcements = await database_1.Announcement.find({ order: { created_at: "DESC" }, take: 50 });
    const counts = await (0, announcementDelivery_1.announcementCounts)(announcements.map((announcement) => announcement.id));
    res.json({
        official: (0, util_2.serializeOfficial)(official),
        announcements: announcements.map((announcement) => ({
            ...announcement,
            delivery: announcement.durable ? counts[announcement.id] : null,
        })),
        limits: { total_attachment_bytes: announcementDelivery_1.ANNOUNCEMENT_MAX_BYTES, max_selected_recipients: 100 },
    });
});
const uploadBytes = new WeakMap();
const boundedStorage = {
    _handleFile(req, file, callback) {
        const chunks = [];
        let size = 0;
        let completed = false;
        file.stream.on("data", (chunk) => {
            if (completed)
                return;
            const total = (uploadBytes.get(req) ?? 0) + chunk.length;
            uploadBytes.set(req, total);
            if (total > announcementDelivery_1.ANNOUNCEMENT_MAX_BYTES) {
                completed = true;
                chunks.length = 0;
                callback(new multer_1.default.MulterError("LIMIT_FILE_SIZE", file.fieldname));
                return;
            }
            chunks.push(chunk);
            size += chunk.length;
        });
        file.stream.once("error", (error) => {
            if (!completed) {
                completed = true;
                callback(error);
            }
        });
        file.stream.once("end", () => {
            if (!completed) {
                completed = true;
                callback(null, { buffer: Buffer.concat(chunks), size });
            }
        });
    },
    _removeFile(req, file, callback) {
        delete file.buffer;
        callback(null);
    },
};
const announcementUpload = (0, multer_1.default)({
    limits: {
        fileSize: Math.min(announcementDelivery_1.ANNOUNCEMENT_MAX_BYTES, util_1.Config.get().limits.message.maxAttachmentSize),
        fields: 10,
        files: Math.min(10, util_1.Config.get().limits.message.maxAttachments),
    },
    storage: boundedStorage,
});
let activeUploads = 0;
router.post("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true }), (req, res, next) => {
    if (activeUploads >= 2) {
        res.setHeader("Retry-After", "5");
        return res.status(503).json({ message: "Announcement upload busy; try again shortly" });
    }
    activeUploads++;
    let released = false;
    const release = () => {
        if (!released) {
            released = true;
            activeUploads--;
        }
    };
    res.once("close", release);
    res.once("finish", release);
    announcementUpload.any()(req, res, next);
}, (req, res, next) => {
    try {
        if (req.body.payload_json)
            req.body = JSON.parse(req.body.payload_json);
        next();
    }
    catch {
        next(new HTTPError_1.HTTPError("Invalid announcement payload", 400));
    }
}, (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminAnnouncementCreateSchema",
    description: "Queue an encrypted announcement from the official account; recipients without encryption keys wait until ready",
}), async (req, res) => {
    const body = req.body;
    const files = req.files ?? [];
    const content = body.body.trim();
    if (!content || content.length > util_1.Config.get().limits.message.maxCharacters)
        throw new HTTPError_1.HTTPError("Announcement text exceeds the message limit or is empty", 400);
    if (files.reduce((sum, file) => sum + file.buffer.length, 0) > announcementDelivery_1.ANNOUNCEMENT_MAX_BYTES)
        throw new HTTPError_1.HTTPError("Attachments exceed the combined 10 MiB limit", 400);
    const selected = body.recipient_ids;
    if (body.audience === "selected" &&
        (!selected?.length ||
            selected.length > 100 ||
            new Set(selected).size !== selected.length ||
            selected.some((id) => !/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n)))
        throw new HTTPError_1.HTTPError("Selected recipients must be 1–100 unique numeric user IDs", 400);
    if (body.audience !== "selected" && selected !== undefined)
        throw new HTTPError_1.HTTPError("Recipient IDs require the selected audience", 400);
    if (body.audience === "selected") {
        const count = await database_1.User.createQueryBuilder("u")
            .where("u.id IN (:...ids)", { ids: selected })
            .andWhere("u.deleted=false AND u.bot=false AND u.system=false AND u.federated_instance IS NULL")
            .getCount();
        if (count !== selected.length)
            throw new HTTPError_1.HTTPError("One or more selected recipients are unavailable", 400);
    }
    const id = util_1.Snowflake.generate();
    await (0, announcementDelivery_1.writeAnnouncementSpool)(id, files);
    const database = (0, database_1.getDatabase)();
    if (!database) {
        await (0, announcementDelivery_1.removeAnnouncementSpool)(id);
        throw new HTTPError_1.HTTPError("Database unavailable", 503);
    }
    let announcement;
    try {
        announcement = await database.transaction(async (manager) => {
            const entity = await manager.getRepository(database_1.Announcement).save({
                id,
                body: content,
                audience: body.audience,
                sent_by: req.user_id,
                durable: true,
                attachment_count: files.length,
                recipient_count: 0,
            });
            const filter = body.audience === "staff"
                ? `AND ((u.rights & CAST($2 AS bigint)) != 0 OR u.id IN (SELECT m.user_id FROM staff_role_members m))`
                : body.audience === "selected"
                    ? `AND ${(0, Sql_1.sqlArrayIncludes)("u.id", "$2")}`
                    : "";
            const args = body.audience === "everyone" ? [id] : [id, body.audience === "staff" ? STAFF_RIGHTS_MASK : selected];
            const queued = await manager.query(`INSERT INTO announcement_deliveries (announcement_id,user_id)
                    SELECT $1,u.id FROM users u WHERE u.deleted=false AND u.bot=false AND u.system=false AND u.federated_instance IS NULL ${filter} RETURNING user_id`, args);
            entity.recipient_count = queued.length;
            await manager.getRepository(database_1.Announcement).update({ id }, { recipient_count: queued.length });
            return entity;
        });
    }
    catch (error) {
        await (0, announcementDelivery_1.removeAnnouncementSpool)(id);
        throw error;
    }
    res.status(201).json({
        ...announcement,
        delivery: { queued: announcement.recipient_count, delivering: 0, delivered: 0, failed: 0 },
    });
    void (0, announcementDelivery_1.runAnnouncementDeliveries)().catch(() => console.error("[Announcement] Delivery deferred; durable queue retained"));
});
exports.default = router;
//# sourceMappingURL=index.js.map