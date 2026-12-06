"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileStorage = void 0;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const node_stream_1 = require("node:stream");
const promises_2 = require("node:stream/promises");
const exif_be_gone_1 = tslib_1.__importDefault(require("exif-be-gone"));
class FileStorage {
    getFsPath(path) {
        const root = (0, node_path_1.resolve)(process.env.STORAGE_LOCATION || "../");
        const filename = (0, node_path_1.resolve)(root, path);
        const child = (0, node_path_1.relative)(root, filename);
        if (path.includes("\0") || child === ".." || child.startsWith("../") || (0, node_path_1.isAbsolute)(child))
            throw new Error("invalid path");
        return filename;
    }
    async safePath(path, create = false) {
        const filename = this.getFsPath(path);
        const root = (0, node_path_1.resolve)(process.env.STORAGE_LOCATION || "../");
        const rootStat = await promises_1.default.lstat(root);
        if (!rootStat.isDirectory() || rootStat.isSymbolicLink())
            throw new Error("unsafe storage root");
        let current = root;
        const pieces = (0, node_path_1.relative)(root, filename).split("/").filter(Boolean);
        for (const [index, piece] of pieces.entries()) {
            current = (0, node_path_1.join)(current, piece);
            try {
                const stat = await promises_1.default.lstat(current);
                if (stat.isSymbolicLink() || (!stat.isDirectory() && (!stat.isFile() || stat.nlink > 1)))
                    throw new Error("unsafe storage entry");
                if (index < pieces.length - 1 && !stat.isDirectory())
                    throw new Error("invalid storage directory");
            }
            catch (error) {
                if (error.code !== "ENOENT")
                    throw error;
                if (create && index < pieces.length - 1) {
                    await promises_1.default.mkdir(current, { mode: 0o700 }).catch((error) => {
                        if (error.code !== "EEXIST")
                            throw error;
                    });
                    const stat = await promises_1.default.lstat(current);
                    if (!stat.isDirectory() || stat.isSymbolicLink())
                        throw new Error("unsafe storage directory");
                }
            }
        }
        return filename;
    }
    async *inventory() {
        const pending = [""];
        while (pending.length) {
            const directory = pending.pop();
            const entries = await promises_1.default.opendir(await this.safePath(directory));
            for await (const entry of entries) {
                const path = directory ? `${directory}/${entry.name}` : entry.name;
                const stat = await promises_1.default.lstat(await this.safePath(path));
                if (stat.isDirectory())
                    pending.push(path);
                else if (stat.isFile())
                    yield { path, size: stat.size };
                else
                    throw new Error("unsafe storage inventory entry");
            }
        }
    }
    async isFile(path) {
        try {
            return (await promises_1.default.lstat(await this.safePath(path))).isFile();
        }
        catch (error) {
            if (["ENOENT", "ENOTDIR"].includes(error.code ?? ""))
                return false;
            throw error;
        }
    }
    async openRead(path, signal) {
        let filename = await this.safePath(path);
        try {
            if ((await promises_1.default.stat(filename)).isDirectory()) {
                const files = (await promises_1.default.readdir(filename)).sort();
                if (!files.length)
                    return null;
                filename = await this.safePath(`${path}/${files[0]}`);
            }
            const handle = await promises_1.default.open(filename, node_fs_1.default.constants.O_RDONLY | node_fs_1.default.constants.O_NOFOLLOW);
            try {
                const stat = await handle.stat();
                if (!stat.isFile() || stat.nlink !== 1 || !Number.isSafeInteger(stat.size)) {
                    await handle.close();
                    return null;
                }
                const stream = handle.createReadStream({
                    autoClose: true,
                    highWaterMark: 64 * 1024,
                    signal,
                });
                stream.on("error", () => undefined);
                return { size: stat.size, stream };
            }
            catch (error) {
                await handle.close();
                throw error;
            }
        }
        catch (error) {
            if (["ENOENT", "ENOTDIR"].includes(error.code ?? ""))
                return null;
            throw error;
        }
    }
    async get(path) {
        const read = await this.openRead(path);
        if (!read)
            return null;
        const chunks = [];
        for await (const chunk of read.stream)
            chunks.push(Buffer.from(chunk));
        return Buffer.concat(chunks);
    }
    async clone(path, newPath) {
        path = await this.safePath(path);
        newPath = await this.safePath(newPath, true);
        await promises_1.default.copyFile(path, newPath, node_fs_1.default.constants.COPYFILE_FICLONE);
    }
    async set(path, value) {
        path = await this.safePath(path, true);
        const temporary = `${path}.${(0, node_crypto_1.randomUUID)()}.tmp`;
        try {
            await (0, promises_2.pipeline)(node_stream_1.Readable.from(value), new exif_be_gone_1.default(), node_fs_1.default.createWriteStream(temporary, { flags: "wx" }));
            await promises_1.default.rename(temporary, path);
        }
        finally {
            await promises_1.default.unlink(temporary).catch((error) => {
                if (error.code !== "ENOENT")
                    throw error;
            });
        }
    }
    async delete(path) {
        try {
            await promises_1.default.unlink(await this.safePath(path));
        }
        catch (error) {
            if (error.code !== "ENOENT")
                throw error;
        }
    }
    async exists(path) {
        try {
            await promises_1.default.access(await this.safePath(path));
            return true;
        }
        catch (error) {
            if (["ENOENT", "ENOTDIR"].includes(error.code ?? ""))
                return false;
            throw error;
        }
    }
    async move(path, newPath) {
        path = await this.safePath(path);
        newPath = await this.safePath(newPath, true);
        await promises_1.default.rename(path, newPath);
    }
}
exports.FileStorage = FileStorage;
//# sourceMappingURL=FileStorage.js.map