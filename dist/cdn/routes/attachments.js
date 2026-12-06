"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = require("node:crypto");
const promises_1 = require("node:stream/promises");
const downloadAdmission_1 = require("../util/downloadAdmission");
const express_1 = require("express");
const multer_1 = tslib_1.__importDefault(require("multer"));
const file_type_1 = require("file-type");
const image_size_1 = tslib_1.__importDefault(require("image-size"));
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const AttachmentFilename_1 = require("@spacebar/util/util/AttachmentFilename");
const cloudUploads_1 = require("../util/cloudUploads");
const uploadAdmission_1 = require("../util/uploadAdmission");
const router = (0, express_1.Router)({ mergeParams: true });
const slotWrites = new Map();
const SANITIZED_CONTENT_TYPE = ["text/html", "text/mhtml", "multipart/related", "application/xhtml+xml"];
router.post("/:channel_id/:message_id", cloudUploads_1.requireInternalUploadSignature, (0, uploadAdmission_1.bufferedUpload)(uploadAdmission_1.internalUploadBufferLimit, util_2.multer.single("file"), async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("file missing");
    const { buffer, mimetype, size, originalname } = req.file;
    const { channel_id, message_id } = req.params;
    const filename = (0, AttachmentFilename_1.cleanAttachmentFilename)(originalname);
    const attachment_id = util_1.Snowflake.generate();
    const path = `attachments/${channel_id}/${attachment_id}/${filename}`;
    const endpoint = util_1.Config.get()?.cdn.endpointPublic?.replace(/\/+$/, "");
    await util_2.storage.set(path, buffer);
    let width;
    let height;
    if (mimetype.includes("image")) {
        try {
            const dimensions = (0, image_size_1.default)(buffer);
            if (dimensions) {
                width = dimensions.width;
                height = dimensions.height;
            }
        }
        catch (e) {
            console.warn("Failed to get image size for attachment of type", mimetype, "because of", e);
        }
    }
    const finalUrl = `${endpoint}/${path}`;
    const file = {
        id: attachment_id,
        channel_id,
        message_id,
        content_type: mimetype,
        filename: filename,
        size,
        url: finalUrl,
        path,
        width,
        height,
    };
    return res.json(file);
}, uploadAdmission_1.internalUploadBufferOverhead));
router.get("/:channel_id/:attachment_id/:filename", util_2.setCacheControl, async (req, res) => {
    const { channel_id, attachment_id, filename } = req.params;
    // const { format } = req.query;
    if (!/^\d+$/.test(channel_id) || !/^\d+$/.test(attachment_id))
        throw new HTTPError_1.HTTPError("File not found", 404);
    const path = `attachments/${channel_id}/${attachment_id}/${filename}`;
    const fullUrl = (req.headers["x-forwarded-proto"] ?? req.protocol) + "://" + (req.headers["x-forwarded-host"] ?? req.hostname) + req.originalUrl;
    let hasValidAuth = false;
    if (req.headers.signature) {
        hasValidAuth = (0, util_1.isRequestSignature)(req.headers.signature);
        if (!hasValidAuth)
            console.warn("[CDN/Attachments] Client sent invalid signature header");
    }
    else if (!util_1.Config.get().security.cdnSignUrls) {
        hasValidAuth = true;
    }
    else {
        hasValidAuth = (0, util_1.hasValidSignature)(new util_1.NewUrlUserSignatureData({
            ip: req.ip,
            userAgent: req.headers["user-agent"],
        }), util_1.UrlSignResult.fromUrl(fullUrl));
        if (!hasValidAuth)
            console.warn("[CDN/Attachments] Client sent invalid attachment URL signature");
    }
    if (!hasValidAuth)
        return res.status(404).send("This content is no longer available.");
    const release = (0, downloadAdmission_1.admitDownload)();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120_000);
    timer.unref();
    const abort = () => {
        if (!res.writableEnded)
            controller.abort();
    };
    res.once("close", abort);
    let file;
    try {
        if (!util_2.storage.openRead)
            throw new HTTPError_1.HTTPError("Streaming storage unavailable", 503);
        file = await util_2.storage.openRead(path, controller.signal);
        if (!file) {
            const att = await database_1.Attachment.findOne({ where: { channel_id, id: attachment_id } });
            if (att?.filename === filename) {
                const attPath = `attachments/${channel_id}/${att.message_id}/${filename}`;
                if (await util_2.storage.exists(attPath))
                    await util_2.storage.move(attPath, path).catch(() => undefined);
                file = await util_2.storage.openRead(path, controller.signal);
            }
        }
        if (!file)
            throw new HTTPError_1.HTTPError("File not found", 404);
        if (controller.signal.aborted)
            throw new HTTPError_1.HTTPError("Download aborted", 408);
        const inspected = await (0, downloadAdmission_1.inspectDownload)(file.stream, file.size);
        const type = await (0, file_type_1.fileTypeFromBuffer)(inspected.prefix);
        if (req.query.format && type?.mime.startsWith("video/")) {
            const releasePreview = (0, downloadAdmission_1.admitPreview)(file.size);
            const releaseFrame = (0, util_1.reserveVideoFrame)();
            try {
                if (!releaseFrame) {
                    res.set("Retry-After", "1");
                    res.status(503).send("Preview capacity is busy");
                    await (0, promises_1.finished)(res);
                    return;
                }
                const chunks = [];
                for await (const chunk of inspected.stream)
                    chunks.push(Buffer.from(chunk));
                const frame = await (0, util_1.extractVideoFrame)(Buffer.concat(chunks, file.size), undefined, true);
                if (!frame) {
                    res.status(415).send("Unable to render a preview frame");
                    await (0, promises_1.finished)(res);
                    return;
                }
                res.set("Content-Type", "image/jpeg");
                res.send(frame);
                await (0, promises_1.finished)(res);
                return;
            }
            finally {
                releaseFrame?.();
                releasePreview();
            }
        }
        if (type)
            res.set("Content-Type", (0, util_2.safeMediaType)(type.mime));
        else {
            res.type(filename);
            const guessed = String(res.get("Content-Type"));
            if (SANITIZED_CONTENT_TYPE.some((x) => guessed.startsWith(x)) || /^(text\/(javascript|xml)|image\/svg)/.test(guessed))
                res.set("Content-Type", "text/plain; charset=utf-8");
            else if (!guessed.startsWith("text/") && !guessed.startsWith("application/json"))
                res.set("Content-Type", "application/octet-stream");
        }
        res.set("Content-Length", String(file.size));
        if (req.method === "HEAD") {
            res.end();
            await (0, promises_1.finished)(res);
            return;
        }
        await (0, promises_1.pipeline)(inspected.stream, res, { signal: controller.signal });
    }
    catch (error) {
        if (!res.headersSent && !res.destroyed)
            throw error;
        if (!res.writableFinished)
            res.destroy();
    }
    finally {
        clearTimeout(timer);
        res.removeListener("close", abort);
        if (file) {
            const closed = (0, promises_1.finished)(file.stream).catch(() => undefined);
            file.stream.destroy();
            await closed;
        }
        release();
    }
});
router.delete("/:channel_id/:attachment_id/:filename", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { channel_id, attachment_id, filename } = req.params;
    const path = `attachments/${channel_id}/${attachment_id}/${filename}`;
    await util_2.storage.delete(path);
    return res.send({ success: true });
});
function parseCloudUpload(req, res, next) {
    const limit = (0, cloudUploads_1.declaredCloudUploadLimit)(res.locals.cloudAttachment);
    const parser = req.is("multipart/form-data")
        ? (0, multer_1.default)({
            storage: multer_1.default.memoryStorage(),
            limits: {
                fileSize: limit,
                files: 1,
                fields: 10,
                fieldSize: 1024,
                parts: 11,
                headerPairs: 64,
            },
        }).single("file")
        : (0, express_1.raw)({ type: () => true, limit, inflate: false });
    parser(req, res, (error) => {
        if (error instanceof multer_1.default.MulterError && error.code === "LIMIT_FILE_SIZE")
            return next(new HTTPError_1.HTTPError("File too large", 413));
        return next(error);
    });
}
router.put("/:channel_id/:batch_id/:attachment_id/:filename", cloudUploads_1.requireCloudUploadReservation, (0, uploadAdmission_1.bufferedUpload)((_req, res) => (0, cloudUploads_1.declaredCloudUploadLimit)(res.locals.cloudAttachment), parseCloudUpload, async (req, res) => {
    const { channel_id, batch_id, attachment_id, filename } = req.params;
    const buffer = req.file?.buffer ?? req.body ?? (res.locals.cloudAttachment.userFileSize === 0 ? Buffer.alloc(0) : undefined);
    if (!Buffer.isBuffer(buffer))
        throw new HTTPError_1.HTTPError("file missing", 400);
    if (buffer.length > util_1.Config.get().cdn.maxAttachmentSize)
        throw new HTTPError_1.HTTPError("File too large", 413);
    const where = {
        uploadFilename: `${channel_id}/${batch_id}/${attachment_id}/${filename}`,
        channelId: channel_id,
        userAttachmentId: attachment_id,
        userFilename: filename,
    };
    const path = `attachments/${channel_id}/${batch_id}/${attachment_id}/${filename}`;
    const write = (slotWrites.get(path) ?? Promise.resolve())
        .catch(() => undefined)
        .then(async () => {
        const att = await database_1.CloudAttachment.findOne({ where });
        if (!att?.userId)
            throw new HTTPError_1.HTTPError("Attachment not found", 404);
        if (buffer.length > (0, cloudUploads_1.declaredCloudUploadLimit)(att))
            throw new HTTPError_1.HTTPError("File too large", 413);
        let mimeType = att.userOriginalContentType;
        if (mimeType === null) {
            const ft = await (0, file_type_1.fileTypeFromBuffer)(buffer);
            mimeType = att.contentType = ft?.mime || "application/octet-stream";
        }
        try {
            const dimensions = mimeType?.includes("image") ? (0, image_size_1.default)(buffer) : mimeType?.startsWith("video/") ? (0, util_1.readVideoDimensions)(buffer) : undefined;
            if (dimensions) {
                att.width = dimensions.width;
                att.height = dimensions.height;
            }
        }
        catch {
            att.width = undefined;
            att.height = undefined;
        }
        await util_2.storage.set(path, buffer, `user:${att.userId}`);
        const kept = await (0, database_1.getDatabase)().transaction(async (manager) => {
            const current = await manager.getRepository(database_1.CloudAttachment).findOne({ lock: { mode: "pessimistic_write" }, where: { ...where, id: att.id } });
            if (!current)
                return false;
            current.contentType = att.contentType;
            current.width = att.width;
            current.height = att.height;
            current.size = buffer.length;
            current.contentHash = (0, node_crypto_1.createHash)("sha256").update(buffer).digest("hex");
            await manager.save(current);
            return true;
        });
        if (kept)
            return;
        await util_2.storage.delete(path);
        throw new HTTPError_1.HTTPError("Attachment not found", 404);
    });
    slotWrites.set(path, write);
    try {
        await write;
    }
    finally {
        if (slotWrites.get(path) === write)
            slotWrites.delete(path);
    }
    return res.status(200).end();
}));
router.delete("/:channel_id/:batch_id/:attachment_id/:filename", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { channel_id, batch_id, attachment_id, filename } = req.params;
    const path = `attachments/${channel_id}/${batch_id}/${attachment_id}/${filename}`;
    const att = await database_1.CloudAttachment.findOne({
        where: {
            uploadFilename: `${channel_id}/${batch_id}/${attachment_id}/${filename}`,
            channelId: channel_id,
            userAttachmentId: attachment_id,
            userFilename: filename,
        },
    });
    if (att) {
        await util_2.storage.delete(path);
        await att.remove();
        await util_2.storage.delete(path);
        return res.send({ success: true });
    }
    return res.status(404).send("Attachment not found");
});
router.post("/:channel_id/:batch_id/:attachment_id/:filename/clone_to_message/:message_id", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { channel_id, batch_id, attachment_id, filename, message_id } = req.params;
    const target = typeof req.query.channel_id === "string" && /^\d+$/.test(req.query.channel_id) ? req.query.channel_id : channel_id;
    const path = `attachments/${channel_id}/${batch_id}/${attachment_id}/${filename}`;
    const destination = typeof req.query.attachment_id === "string" && /^\d+$/.test(req.query.attachment_id) ? req.query.attachment_id : message_id;
    const newPath = `attachments/${target}/${destination}/${filename}`;
    const att = await database_1.CloudAttachment.findOne({
        where: {
            uploadFilename: `${channel_id}/${batch_id}/${attachment_id}/${filename}`,
            channelId: channel_id,
            userAttachmentId: attachment_id,
            userFilename: filename,
        },
    });
    if (att) {
        await util_2.storage.clone(path, newPath);
        return res.send({ success: true, new_path: newPath });
    }
    return res.status(404).send("Attachment not found");
});
exports.default = router;
//# sourceMappingURL=attachments.js.map