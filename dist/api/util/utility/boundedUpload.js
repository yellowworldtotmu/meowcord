"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_UPLOAD_REQUEST_BYTES = void 0;
exports.boundedMemoryStorage = boundedMemoryStorage;
exports.boundedMessageUpload = boundedMessageUpload;
const tslib_1 = require("tslib");
const multer_1 = tslib_1.__importDefault(require("multer"));
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
exports.MAX_UPLOAD_REQUEST_BYTES = 100 * 1024 * 1024;
function boundedMemoryStorage(totalBytes = exports.MAX_UPLOAD_REQUEST_BYTES) {
    const uploadBytes = new WeakMap();
    return {
        _handleFile(req, file, callback) {
            let chunks = [];
            let size = 0;
            let failed = false;
            const fail = (error) => {
                if (failed)
                    return;
                failed = true;
                chunks = [];
                callback(error);
            };
            file.stream.on("data", (chunk) => {
                if (failed)
                    return;
                const total = (uploadBytes.get(req) ?? 0) + chunk.length;
                uploadBytes.set(req, total);
                if (total > totalBytes)
                    return fail(new multer_1.default.MulterError("LIMIT_FILE_SIZE", file.fieldname));
                size += chunk.length;
                chunks.push(chunk);
            });
            file.stream.on("error", fail);
            file.stream.on("limit", () => fail(new multer_1.default.MulterError("LIMIT_FILE_SIZE", file.fieldname)));
            file.stream.on("end", () => {
                if (!failed)
                    callback(null, { buffer: Buffer.concat(chunks), size });
            });
        },
        _removeFile(_req, file, callback) {
            delete file.buffer;
            callback(null);
        },
    };
}
function boundedMessageUpload(storage = boundedMemoryStorage()) {
    return (req, res, next) => {
        const { maxAttachmentSize, maxAttachments } = util_1.Config.get().limits.message;
        return (0, multer_1.default)({
            limits: {
                fileSize: Math.min(maxAttachmentSize, 25 * 1024 * 1024),
                files: Math.min(maxAttachments, 10),
                fields: 10,
                parts: 20,
                fieldSize: 1024 * 1024,
            },
            storage,
        }).any()(req, res, (error) => next(error instanceof multer_1.default.MulterError ? new HTTPError_1.HTTPError(error.message, 413) : error));
    };
}
//# sourceMappingURL=boundedUpload.js.map