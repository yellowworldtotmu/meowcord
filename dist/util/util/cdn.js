"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadDeadline = void 0;
exports.uploadFile = uploadFile;
exports.uploadMessageFiles = uploadMessageFiles;
exports.handleFile = handleFile;
exports.deleteFile = deleteFile;
const tslib_1 = require("tslib");
const form_data_1 = tslib_1.__importDefault(require("form-data"));
const HTTPError_1 = require("lambert-server/HTTPError");
const AttachmentFilename_1 = require("./AttachmentFilename");
const storageOwnership_1 = require("../../cdn/util/storageOwnership");
const Config_1 = require("./Config");
async function uploadFile(path, 
// These are the only props we use, don't need to enforce the full type.
file, principal, deadline) {
    if (principal)
        return storageOwnership_1.storageOwnership.run(principal, () => uploadFile(path, file, undefined, deadline));
    if (!file?.buffer)
        throw new HTTPError_1.HTTPError("Missing file in body");
    const form = new form_data_1.default();
    form.append("file", file.buffer, {
        contentType: file.mimetype,
        filename: file.originalname,
    });
    const response = await fetch(`${Config_1.Config.get().cdn.endpointPrivate?.replace(/\/+$/, "")}${path}`, {
        headers: {
            signature: Config_1.Config.get().security.requestSignature,
            ...(storageOwnership_1.storageOwnership.getStore() ? { "x-storage-principal": storageOwnership_1.storageOwnership.getStore() } : {}),
            ...form.getHeaders(),
        },
        signal: deadline ? AbortSignal.any([AbortSignal.timeout(30000), deadline]) : AbortSignal.timeout(30000),
        redirect: "error",
        method: "POST",
        body: form.getBuffer(),
    });
    const result = (await readCdnResponse(response));
    if (response.status !== 200)
        throw result;
    return result;
}
const uploadDeadline = () => AbortSignal.timeout(Math.max(1, Config_1.Config.get().cdn.uploadDeadlineSeconds) * 1000);
exports.uploadDeadline = uploadDeadline;
async function uploadMessageFiles(path, files, declared = [], principal) {
    const isStub = (attachment) => !("url" in attachment) && !("uploaded_filename" in attachment);
    const stubs = declared.filter(isStub);
    const uploaded = [];
    const deadline = (0, exports.uploadDeadline)();
    for (const [index, file] of files.entries()) {
        const slot = /(\d+)\]?$/.exec(file.fieldname)?.[1] ?? String(index);
        const meta = stubs.find((stub) => String(stub.id) === slot);
        const result = await uploadFile(path, file, principal, deadline);
        if (!meta) {
            uploaded.push(result);
            continue;
        }
        const filename = (0, AttachmentFilename_1.declaredAttachmentFilename)(meta.filename) ?? result.filename;
        uploaded.push({
            ...result,
            filename,
            title: meta.title,
            description: meta.description,
            duration_secs: meta.duration_secs,
            waveform: meta.waveform,
            flags: meta.is_spoiler || filename.startsWith("SPOILER_") ? 1 << 3 : undefined,
        });
    }
    return [...declared.filter((attachment) => !isStub(attachment)), ...uploaded];
}
async function handleFile(path, body, principal) {
    if (!body || !body.startsWith("data:"))
        return undefined;
    try {
        const mimetype = body.split(":")[1].split(";")[0];
        const buffer = Buffer.from(body.split(",")[1], "base64");
        const { id } = await uploadFile(path, {
            buffer,
            mimetype,
            originalname: "banner",
        }, principal);
        return id;
    }
    catch (error) {
        console.error(error);
        throw new HTTPError_1.HTTPError(`Internal CDN error: Invalid response from POST $CDN${path}: ${error.message}`);
    }
}
async function deleteFile(path) {
    const response = await fetch(`${Config_1.Config.get().cdn.endpointPrivate?.replace(/\/+$/, "")}${path}`, {
        headers: {
            signature: Config_1.Config.get().security.requestSignature,
            ...(storageOwnership_1.storageOwnership.getStore() ? { "x-storage-principal": storageOwnership_1.storageOwnership.getStore() } : {}),
        },
        signal: AbortSignal.timeout(30000),
        redirect: "error",
        method: "DELETE",
    });
    const result = await readCdnResponse(response);
    if (response.status !== 200)
        throw result;
    return result;
}
async function readCdnResponse(response) {
    if (!response.body)
        throw new HTTPError_1.HTTPError("Empty CDN response", 502);
    const reader = response.body.getReader();
    const chunks = [];
    let bytes = 0;
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk.done)
                break;
            bytes += chunk.value.byteLength;
            if (bytes > 512 * 1024)
                throw new HTTPError_1.HTTPError("CDN response too large", 502);
            chunks.push(chunk.value);
        }
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
    finally {
        await reader.cancel().catch(() => { });
        reader.releaseLock();
    }
}
//# sourceMappingURL=cdn.js.map