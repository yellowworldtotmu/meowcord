"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachmentUploadAdmission = exports.UploadAdmission = exports.internalUploadBufferOverhead = exports.internalUploadBufferLimit = exports.UploadAdmissionError = exports.INTERNAL_UPLOAD_FILE_LIMIT = exports.INTERNAL_UPLOAD_OVERHEAD = exports.CLOUD_UPLOAD_OVERHEAD = void 0;
exports.bufferedUpload = bufferedUpload;
const tslib_1 = require("tslib");
const HTTPError_1 = require("lambert-server/HTTPError");
const node_process_1 = tslib_1.__importDefault(require("node:process"));
const DEFAULT_BYTE_BUDGET = 1024 * 1024 * 1024;
const DEFAULT_CONCURRENCY = 16;
exports.CLOUD_UPLOAD_OVERHEAD = 64 * 1024;
exports.INTERNAL_UPLOAD_OVERHEAD = 64 * 1024 * 1024;
exports.INTERNAL_UPLOAD_FILE_LIMIT = 100 * 1024 * 1024;
class UploadAdmissionError extends HTTPError_1.HTTPError {
    retryable;
    constructor(message, code, retryable = false) {
        super(message, code);
        this.retryable = retryable;
    }
}
exports.UploadAdmissionError = UploadAdmissionError;
function configuredInteger(name, fallback, maximum = Number.MAX_SAFE_INTEGER) {
    const value = node_process_1.default.env[name];
    if (value === undefined)
        return fallback;
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1 || Number(value) > maximum)
        throw new UploadAdmissionError("Upload buffering configuration is invalid", 503);
    return Number(value);
}
function internalContentLength(req) {
    const value = req.headers["content-length"];
    if (value === undefined)
        return undefined;
    if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
        throw new UploadAdmissionError("Invalid upload Content-Length", 400);
    const length = Number(value);
    if (length > exports.INTERNAL_UPLOAD_FILE_LIMIT + exports.INTERNAL_UPLOAD_OVERHEAD)
        throw new UploadAdmissionError("Upload body exceeds allowed multipart size", 413);
    return length;
}
const internalUploadBufferLimit = (req) => Math.min(exports.INTERNAL_UPLOAD_FILE_LIMIT, internalContentLength(req) ?? exports.INTERNAL_UPLOAD_FILE_LIMIT);
exports.internalUploadBufferLimit = internalUploadBufferLimit;
const internalUploadBufferOverhead = (req) => {
    const length = internalContentLength(req);
    return length === undefined ? exports.INTERNAL_UPLOAD_OVERHEAD : Math.min(exports.INTERNAL_UPLOAD_OVERHEAD, length * 4 + exports.CLOUD_UPLOAD_OVERHEAD);
};
exports.internalUploadBufferOverhead = internalUploadBufferOverhead;
class UploadAdmission {
    capacity;
    active = 0;
    reserved = 0;
    constructor(capacity) {
        this.capacity = capacity;
    }
    reserve(fileBytes, overhead) {
        const { bytes, concurrent } = this.capacity();
        if (!Number.isSafeInteger(bytes) || bytes < 1 || !Number.isSafeInteger(concurrent) || concurrent < 1 || concurrent > 64)
            throw new UploadAdmissionError("Upload buffering configuration is invalid", 503);
        const weight = fileBytes * 2 + overhead;
        if (!Number.isSafeInteger(fileBytes) || fileBytes < 0 || !Number.isSafeInteger(overhead) || overhead < 0 || !Number.isSafeInteger(weight) || weight > bytes)
            throw new UploadAdmissionError("Upload exceeds this server's buffering capacity", 413);
        if (this.active >= concurrent || weight > bytes - this.reserved)
            throw new UploadAdmissionError("Upload buffering capacity is busy; retry shortly", 503, true);
        this.active++;
        this.reserved += weight;
        let released = false;
        return () => {
            if (released)
                return;
            released = true;
            this.active--;
            this.reserved -= weight;
        };
    }
}
exports.UploadAdmission = UploadAdmission;
exports.attachmentUploadAdmission = new UploadAdmission(() => ({
    bytes: configuredInteger("CDN_UPLOAD_BUFFER_BUDGET_BYTES", DEFAULT_BYTE_BUDGET),
    concurrent: configuredInteger("CDN_UPLOAD_MAX_CONCURRENT", DEFAULT_CONCURRENCY, 64),
}));
function bufferedUpload(limit, parser, handler, overhead = exports.CLOUD_UPLOAD_OVERHEAD, admission = exports.attachmentUploadAdmission) {
    return async (req, res, next) => {
        let release;
        let failed = false;
        let failure;
        try {
            release = admission.reserve(limit(req, res), typeof overhead === "function" ? overhead(req, res) : overhead);
            await new Promise((resolve, reject) => {
                parser(req, res, (error) => (error ? reject(error) : resolve()));
            });
            if ((req.destroyed && !req.complete) || res.destroyed)
                throw new HTTPError_1.HTTPError("Upload request was aborted", 400);
            await handler(req, res);
        }
        catch (error) {
            failed = true;
            failure = error;
        }
        finally {
            if (req.file)
                delete req.file.buffer;
            req.body = undefined;
            release?.();
        }
        if (failed) {
            if (failure instanceof UploadAdmissionError && failure.retryable)
                res.set("Retry-After", "1");
            next(failure);
        }
    };
}
//# sourceMappingURL=uploadAdmission.js.map