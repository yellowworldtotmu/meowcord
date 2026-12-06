"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileQuotaStorageAdapter = void 0;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const node_stream_1 = require("node:stream");
const promises_2 = require("node:stream/promises");
const exif_be_gone_1 = tslib_1.__importDefault(require("exif-be-gone"));
const HTTPError_1 = require("lambert-server/HTTPError");
const METADATA = ".storage-quota";
const digest = (value) => (0, node_crypto_1.createHash)("sha256").update(value).digest("hex");
const same = (a, b) => a.dev === b.dev && a.ino === b.ino && a.bytes === b.bytes && a.sha256 === b.sha256;
const missing = (error) => error.code === "ENOENT";
class FileQuotaStorageAdapter {
    namespace;
    options;
    root;
    constructor(root, namespace, options = {}) {
        this.namespace = namespace;
        this.options = options;
        this.root = this.initialize(root);
    }
    async initialize(root) {
        const absolute = (0, node_path_1.resolve)(root);
        const stat = await promises_1.default.lstat(absolute);
        if (!stat.isDirectory() || stat.isSymbolicLink())
            throw new HTTPError_1.HTTPError("Unsafe storage root", 503);
        const canonical = await promises_1.default.realpath(absolute);
        for (const part of [METADATA, `${METADATA}/objects`, `${METADATA}/operations`, `${METADATA}/locks`])
            await this.safePath(canonical, part, true);
        if (!this.namespace || this.namespace.length > 128)
            throw new HTTPError_1.HTTPError("Invalid storage namespace", 400);
        const binding = await this.safePath(canonical, `${METADATA}/namespace.json`);
        let handle;
        try {
            handle = await promises_1.default.open(binding, "wx", 0o600);
            await handle.writeFile(JSON.stringify({ namespace: this.namespace }));
            await handle.sync();
        }
        catch (error) {
            if (error.code !== "EEXIST")
                throw error;
        }
        finally {
            await handle?.close();
        }
        await this.syncDirectory((0, node_path_1.dirname)(binding));
        const stored = await this.read(binding);
        if (!stored || stored.namespace !== this.namespace)
            throw new HTTPError_1.HTTPError("Storage namespace requires reviewed inventory migration", 503);
        return canonical;
    }
    validate(path) {
        if (!path ||
            path.length > 2048 ||
            (0, node_path_1.isAbsolute)(path) ||
            /[\\\0]/.test(path) ||
            !path.split("/").every((part) => part && part !== "." && part !== "..") ||
            path.split("/")[0] === METADATA)
            throw new HTTPError_1.HTTPError("Invalid storage path", 400);
    }
    async safePath(root, path, directory = false) {
        const pieces = path.split("/");
        let current = root;
        for (let i = 0; i < pieces.length; i++) {
            current = (0, node_path_1.join)(current, pieces[i]);
            const wantDirectory = i < pieces.length - 1 || directory;
            try {
                const stat = await promises_1.default.lstat(current);
                if (stat.isSymbolicLink() || (wantDirectory && !stat.isDirectory()) || (!wantDirectory && (!stat.isFile() || stat.nlink !== 1)))
                    throw new HTTPError_1.HTTPError("Unsafe storage object", 503);
            }
            catch (error) {
                if (!missing(error))
                    throw error;
                if (wantDirectory) {
                    await promises_1.default.mkdir(current, { mode: 0o700 }).catch(async (error) => {
                        if (error.code !== "EEXIST")
                            throw error;
                        const stat = await promises_1.default.lstat(current);
                        if (!stat.isDirectory() || stat.isSymbolicLink())
                            throw new HTTPError_1.HTTPError("Unsafe storage directory", 503);
                    });
                }
            }
        }
        return current;
    }
    async target(path) {
        this.validate(path);
        return this.safePath(await this.root, path);
    }
    async metadata(kind, value) {
        return this.safePath(await this.root, `${METADATA}/${kind}/${digest(value)}`);
    }
    async fingerprint(path) {
        let handle;
        try {
            handle = await promises_1.default.open(path, node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
            const before = await handle.stat({ bigint: true });
            if (!before.isFile() || before.nlink !== 1n)
                throw new HTTPError_1.HTTPError("Unsafe storage object", 503);
            const hash = (0, node_crypto_1.createHash)("sha256");
            for await (const chunk of handle.createReadStream({ autoClose: false }))
                hash.update(chunk);
            const after = await handle.stat({ bigint: true });
            if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size || before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs)
                throw new HTTPError_1.HTTPError("Storage object changed during verification", 409);
            return {
                dev: after.dev.toString(),
                ino: after.ino.toString(),
                bytes: after.size.toString(),
                sha256: hash.digest("hex"),
            };
        }
        catch (error) {
            if (missing(error))
                return null;
            throw error;
        }
        finally {
            await handle?.close();
        }
    }
    async read(path) {
        let handle;
        try {
            handle = await promises_1.default.open(path, node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
            const stat = await handle.stat();
            if (!stat.isFile() || stat.nlink !== 1 || stat.size > 16384)
                throw new HTTPError_1.HTTPError("Invalid storage metadata", 503);
            return JSON.parse(await handle.readFile("utf8"));
        }
        catch (error) {
            if (missing(error))
                return null;
            throw error;
        }
        finally {
            await handle?.close();
        }
    }
    async syncDirectory(path) {
        const handle = await promises_1.default.open(path, node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
        try {
            await handle.sync();
        }
        finally {
            await handle.close();
        }
    }
    async record(path, value) {
        const temporary = `${path}.${(0, node_crypto_1.randomUUID)()}.tmp`;
        const handle = await promises_1.default.open(temporary, "wx", 0o600);
        try {
            await handle.writeFile(JSON.stringify(value));
            await handle.sync();
        }
        finally {
            await handle.close();
        }
        try {
            await promises_1.default.rename(temporary, path);
            await this.syncDirectory((0, node_path_1.dirname)(path));
        }
        finally {
            await promises_1.default.unlink(temporary).catch((error) => {
                if (!missing(error))
                    throw error;
            });
        }
    }
    async generation(path) {
        const target = await this.target(path);
        const record = await this.read(await this.metadata("objects", path));
        const actual = await this.fingerprint(target);
        if ((!record || record.deleted) && !actual)
            return null;
        if (!record || !actual || typeof record.generation !== "string" || !record.fingerprint || !same(record.fingerprint, actual))
            throw new HTTPError_1.HTTPError("Uninventoried or changed storage object", 503);
        return record;
    }
    async locked(paths, callback) {
        const locks = [];
        try {
            for (const path of [...new Set(paths)].sort()) {
                this.validate(path);
                const lock = (0, node_path_1.join)(await this.root, METADATA, "locks", digest(path));
                await this.safePath(await this.root, `${METADATA}/locks`, true);
                await promises_1.default.mkdir(lock, { mode: 0o700 }).catch((error) => {
                    if (error.code === "EEXIST")
                        throw new HTTPError_1.HTTPError("Storage object is busy or requires recovery", 409);
                    throw error;
                });
                locks.push(lock);
            }
            return await callback();
        }
        finally {
            for (const lock of locks.reverse())
                await promises_1.default.rmdir(lock);
        }
    }
    checkRequest(request) {
        if (request.namespace !== this.namespace ||
            !request.id ||
            request.id.length > 128 ||
            typeof request.upperBytes !== "bigint" ||
            request.upperBytes < 0n ||
            request.upperBytes > 9223372036854775807n)
            throw new HTTPError_1.HTTPError("Invalid storage operation", 400);
        this.validate(request.path);
    }
    verifyIntent(intent, request, kind, source) {
        if (intent.namespace !== request.namespace ||
            intent.id !== request.id ||
            intent.path !== request.path ||
            intent.upperBytes !== request.upperBytes.toString() ||
            intent.kind !== kind ||
            JSON.stringify(intent.source) !== JSON.stringify(source))
            throw new HTTPError_1.HTTPError("Storage operation identity conflict", 409);
    }
    async write(request, data) {
        if (BigInt(data.length) > request.upperBytes)
            throw new HTTPError_1.HTTPError("File exceeds storage reservation", 413);
        return this.perform(request, "write", undefined, () => node_stream_1.Readable.from(data), true);
    }
    async clone(request, source) {
        this.validate(source.path);
        if (request.path === source.path)
            throw new HTTPError_1.HTTPError("Clone requires a distinct destination", 400);
        return this.perform(request, "clone", source, async () => {
            const original = await this.generation(source.path);
            if (!original || original.generation !== source.generation)
                throw new HTTPError_1.HTTPError("Clone source generation mismatch", 409);
            if (BigInt(original.fingerprint.bytes) > request.upperBytes)
                throw new HTTPError_1.HTTPError("Clone exceeds storage reservation", 413);
            const handle = await promises_1.default.open(await this.target(source.path), node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
            return handle.createReadStream();
        }, false);
    }
    async perform(request, kind, source, input, transform) {
        this.checkRequest(request);
        return this.locked([request.path, ...(source ? [source.path] : [])], async () => {
            const target = await this.target(request.path), metadata = await this.metadata("objects", request.path), operation = await this.metadata("operations", request.id);
            let intent = await this.read(operation);
            if (intent) {
                this.verifyIntent(intent, request, kind, source);
                const actual = await this.fingerprint(target);
                if (intent.result && actual && same(intent.result, actual)) {
                    await this.record(metadata, { generation: request.id, fingerprint: actual });
                    return { generation: request.id, bytes: BigInt(actual.bytes) };
                }
                throw new HTTPError_1.HTTPError("Storage operation requires recovery", 409);
            }
            const prior = await this.generation(request.path);
            const temporary = `${target}.${digest(request.id)}.quota-tmp`;
            intent = {
                namespace: request.namespace,
                id: request.id,
                path: request.path,
                upperBytes: request.upperBytes.toString(),
                kind,
                source,
                prior,
                result: null,
                temporary,
            };
            await this.record(operation, intent);
            await this.options.checkpoint?.("prepared");
            let written = 0n;
            const bound = new node_stream_1.Transform({
                transform(chunk, _encoding, callback) {
                    written += BigInt(chunk.length);
                    callback(written > request.upperBytes ? new HTTPError_1.HTTPError("Transformed file exceeds storage reservation", 413) : null, chunk);
                },
            });
            try {
                const stream = await input();
                const output = node_fs_1.default.createWriteStream(temporary, { flags: "wx", mode: 0o600 });
                if (transform)
                    await (0, promises_2.pipeline)(stream, this.options.transform?.() ?? new exif_be_gone_1.default(), bound, output);
                else
                    await (0, promises_2.pipeline)(stream, bound, output);
                const handle = await promises_1.default.open(temporary, node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
                try {
                    await handle.sync();
                }
                finally {
                    await handle.close();
                }
                const result = await this.fingerprint(temporary);
                if (!result || BigInt(result.bytes) > request.upperBytes)
                    throw new HTTPError_1.HTTPError("Invalid stored size", 503);
                if (source) {
                    const original = await this.generation(source.path);
                    if (!original || original.generation !== source.generation || original.fingerprint.bytes !== result.bytes || original.fingerprint.sha256 !== result.sha256)
                        throw new HTTPError_1.HTTPError("Clone source changed", 409);
                }
                intent.result = result;
                await this.record(operation, intent);
                await this.options.checkpoint?.("written");
                const current = await this.generation(request.path);
                if (JSON.stringify(current) !== JSON.stringify(prior))
                    throw new HTTPError_1.HTTPError("Storage destination changed", 409);
                await this.target(request.path);
                await promises_1.default.rename(temporary, target);
                await this.syncDirectory((0, node_path_1.dirname)(target));
                await this.options.checkpoint?.("renamed");
                await this.record(metadata, { generation: request.id, fingerprint: result });
                await this.options.checkpoint?.("recorded");
                return { generation: request.id, bytes: BigInt(result.bytes) };
            }
            finally {
                await promises_1.default.unlink(temporary).catch((error) => {
                    if (!missing(error))
                        throw error;
                });
            }
        });
    }
    async unchanged(request) {
        this.checkRequest(request);
        return this.locked([request.path], async () => {
            const intent = await this.read(await this.metadata("operations", request.id));
            if (!intent)
                return false;
            if (intent.namespace !== request.namespace || intent.path !== request.path || intent.id !== request.id || intent.upperBytes !== request.upperBytes.toString())
                return false;
            const actual = await this.fingerprint(await this.target(request.path));
            const expectedTemporary = `${await this.target(request.path)}.${digest(request.id)}.quota-tmp`;
            if (intent.temporary !== expectedTemporary)
                return false;
            const staging = await this.fingerprint(expectedTemporary);
            if (staging)
                return false;
            return intent.prior ? !!actual && same(intent.prior.fingerprint, actual) : actual === null;
        });
    }
    async remove(path, generation) {
        await this.locked([path], async () => {
            const target = await this.target(path), metadata = await this.metadata("objects", path);
            const record = await this.read(metadata);
            const actual = await this.fingerprint(target);
            if (!record || record.generation !== generation)
                throw new HTTPError_1.HTTPError("Storage delete generation mismatch", 409);
            if (actual && !same(record.fingerprint, actual))
                throw new HTTPError_1.HTTPError("Storage object changed", 409);
            await this.options.checkpoint?.("before-delete");
            const confirmed = await this.fingerprint(target);
            if (confirmed && !same(record.fingerprint, confirmed))
                throw new HTTPError_1.HTTPError("Storage object changed before deletion", 409);
            if (confirmed)
                await promises_1.default.unlink(target);
            await this.syncDirectory((0, node_path_1.dirname)(target));
            await this.options.checkpoint?.("deleted");
            if (await this.fingerprint(target))
                throw new HTTPError_1.HTTPError("Storage deletion not confirmed", 503);
            await this.record(metadata, { ...record, deleted: true });
            await this.syncDirectory((0, node_path_1.dirname)(metadata));
        });
    }
}
exports.FileQuotaStorageAdapter = FileQuotaStorageAdapter;
//# sourceMappingURL=FileQuotaStorageAdapter.js.map