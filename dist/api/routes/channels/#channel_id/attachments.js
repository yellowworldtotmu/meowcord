"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "UploadAttachmentRequestSchema",
    responses: {
        200: {
            body: "UploadAttachmentResponseSchema",
        },
        404: {},
        403: {},
        429: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const payload = req.body;
    const { channel_id } = req.params;
    const user = req.user;
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
    const permission = await (0, util_1.getPermission)(req.user_id, channel.guild_id, channel.id);
    if (!permission.has(util_1.Permissions.FLAGS.ATTACH_FILES) || !permission.has(util_1.Permissions.FLAGS.VIEW_CHANNEL)) {
        return res.status(403).json({
            code: 403,
            message: "Missing Permissions: ATTACH_FILES",
        });
    }
    const cdnUrl = util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
    const batchId = `CLOUD_${user.id}_${extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 128)}`;
    const maxAttachmentSize = util_1.Config.get().cdn.maxAttachmentSize;
    const batchLimit = Math.min(100, util_1.Config.get().limits.message.maxAttachments);
    if (!Number.isSafeInteger(maxAttachmentSize) || maxAttachmentSize < 1 || !Number.isSafeInteger(batchLimit) || batchLimit < 1)
        throw new HTTPError_1.HTTPError("Uploads are unavailable", 503);
    if (!payload.files.length || payload.files.length > batchLimit)
        throw new HTTPError_1.HTTPError("Too many attachments in one upload request", 400);
    const seenIds = [];
    for (const file of payload.files) {
        if (file.id !== undefined && !/^[a-zA-Z0-9_-]{1,64}$/.test(file.id))
            throw new HTTPError_1.HTTPError("Invalid attachment ID", 400);
        if (seenIds.includes(file.id)) {
            return res.status(400).json({
                code: 400,
                message: `Duplicate attachment ID: ${file.id}`,
            });
        }
        seenIds.push(file.id);
        file.filename = file.filename.replaceAll(" ", "_").replace(/[^a-zA-Z0-9._-]+/g, "");
        if (!file.filename || file.filename === "." || file.filename === ".." || file.filename.length > 255)
            throw new HTTPError_1.HTTPError("Invalid attachment filename", 400);
        if (!Number.isSafeInteger(file.file_size) || file.file_size < 0 || file.file_size > maxAttachmentSize) {
            return res.status(400).json({
                code: 40005,
                message: "Request entity too large",
            });
        }
    }
    const attachments = await (0, database_1.getDatabase)().transaction(async (manager) => {
        await manager.getRepository(database_1.User).createQueryBuilder("user").select("user.id").where("user.id = :id", { id: user.id }).setLock("pessimistic_write").getOneOrFail();
        const pending = await manager
            .getRepository(database_1.CloudAttachment)
            .createQueryBuilder("attachment")
            .select("COUNT(*)", "count")
            .addSelect(`COALESCE(SUM(${(0, Sql_1.sqlGreatest)("COALESCE(attachment.user_file_size, 0)", "COALESCE(attachment.size, 0)", "0")}), 0)`, "bytes")
            .addSelect("COALESCE(SUM(CASE WHEN attachment.size IS NULL THEN 1 ELSE 0 END), 0)", "pending_count")
            .addSelect(`COALESCE(SUM(CASE WHEN attachment.size IS NULL THEN ${(0, Sql_1.sqlGreatest)("COALESCE(attachment.user_file_size, 0)", "0")} ELSE 0 END), 0)`, "pending_bytes")
            .where("attachment.user_id = :id", { id: user.id })
            .getRawOne();
        const pendingBytes = payload.files.reduce((total, file) => total + file.file_size, 0);
        const byteLimit = Math.max(maxAttachmentSize, 1024 * 1024 * 1024);
        if (!pending ||
            Number(pending.pending_count) + payload.files.length > 32 ||
            Number(pending.pending_bytes) + pendingBytes > byteLimit ||
            Number(pending.count) + payload.files.length > 512 ||
            Number(pending.bytes) + pendingBytes > Math.max(maxAttachmentSize, 2 * 1024 * 1024 * 1024))
            throw new HTTPError_1.HTTPError("Too many pending uploads. Finish or cancel an upload first.", 429);
        const newAttachments = payload.files.map((attachment) => database_1.CloudAttachment.create({
            userId: user.id,
            channelId: channel.id,
            uploadFilename: `${channel_id}/${batchId}/${attachment.id ?? "0"}/${attachment.filename}`,
            userAttachmentId: attachment.id ?? "0",
            userFilename: attachment.filename,
            userFileSize: attachment.file_size,
            userIsClip: attachment.is_clip,
            userOriginalContentType: attachment.original_content_type,
        }));
        return manager.save(newAttachments);
    });
    res.send({
        attachments: attachments.map((a) => ({
            id: a.userAttachmentId,
            upload_filename: a.uploadFilename,
            upload_url: `${cdnUrl}/attachments/${a.uploadFilename}`,
            original_content_type: a.userOriginalContentType,
        })),
    });
});
router.delete("/:cloud_attachment_url", (0, middlewares_1.route)({}), async (req, res) => {
    const { channel_id, cloud_attachment_url } = req.params;
    const user = req.user;
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
    const att = await database_1.CloudAttachment.findOneOrFail({
        where: { uploadFilename: decodeURI(cloud_attachment_url) },
    });
    if (att.userId !== user.id) {
        return res.status(403).json({
            code: 403,
            message: "You do not own this attachment.",
        });
    }
    if (att.channelId !== channel.id) {
        return res.status(400).json({
            code: 400,
            message: "Attachment does not belong to this channel.",
        });
    }
    const response = await fetch(`${util_1.Config.get().cdn.endpointPrivate}/attachments/${att.uploadFilename}`, {
        headers: {
            signature: util_1.Config.get().security.requestSignature,
        },
        method: "DELETE",
        signal: AbortSignal.timeout(30000),
    });
    if (response.ok)
        await att.remove();
    return res.status(response.status).send(response.body);
});
exports.default = router;
//# sourceMappingURL=attachments.js.map