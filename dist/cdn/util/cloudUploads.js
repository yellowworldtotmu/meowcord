"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireInternalUploadSignature = requireInternalUploadSignature;
exports.declaredCloudUploadLimit = declaredCloudUploadLimit;
exports.requireCloudUploadReservation = requireCloudUploadReservation;
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
function requireInternalUploadSignature(req, _res, next) {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        return next(new HTTPError_1.HTTPError("Invalid request signature", 403));
    return next();
}
function declaredCloudUploadLimit(attachment) {
    const configured = util_1.Config.get().cdn.maxAttachmentSize;
    const declared = attachment.userFileSize;
    if (!Number.isSafeInteger(configured) || configured < 1)
        throw new HTTPError_1.HTTPError("Uploads are unavailable", 503);
    if (typeof declared !== "number" || !Number.isSafeInteger(declared) || declared < 0 || declared > configured)
        throw new HTTPError_1.HTTPError("Invalid upload reservation", 400);
    return declared;
}
async function requireCloudUploadReservation(req, res, next) {
    try {
        const { channel_id, batch_id, attachment_id, filename } = req.params;
        const attachment = await database_1.CloudAttachment.findOne({
            where: {
                uploadFilename: `${channel_id}/${batch_id}/${attachment_id}/${filename}`,
                channelId: channel_id,
                userAttachmentId: attachment_id,
                userFilename: filename,
            },
        });
        if (!attachment || !attachment.userId)
            throw new HTTPError_1.HTTPError("Attachment not found", 404);
        const limit = declaredCloudUploadLimit(attachment);
        const contentLength = req.headers["content-length"];
        if (contentLength !== undefined) {
            const length = Number(contentLength);
            const overhead = req.is("multipart/form-data") ? 16 * 1024 : 0;
            if (!Number.isSafeInteger(length) || length < 0 || length > limit + overhead)
                throw new HTTPError_1.HTTPError("File too large", 413);
        }
        res.locals.cloudAttachment = attachment;
        return next();
    }
    catch (error) {
        return next(error);
    }
}
//# sourceMappingURL=cloudUploads.js.map