"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_os_1 = require("node:os");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_test_1 = require("node:test");
const node_util_1 = require("node:util");
const node_zlib_1 = tslib_1.__importDefault(require("node:zlib"));
const ClientAssetCompression_1 = require("./ClientAssetCompression");
const gzip = (0, node_util_1.promisify)(node_zlib_1.default.gzip);
const limits = { bytes: 16384, entries: 4, sourceBytes: 8192, inflight: 2 };
const fixture = async (t) => {
    const dir = await promises_1.default.mkdtemp(node_path_1.default.join((0, node_os_1.tmpdir)(), "fosscord-client-compression-"));
    t.after(() => promises_1.default.rm(dir, { recursive: true, force: true }));
    const write = async (name, body = "test asset".repeat(400)) => {
        const file = node_path_1.default.join(dir, name);
        await promises_1.default.writeFile(file, body);
        return file;
    };
    return { dir, write };
};
(0, node_test_1.test)("concurrent and repeated requests reuse one compressed representation", async (t) => {
    const { write } = await fixture(t);
    const file = await write("vencord.js");
    const stat = await promises_1.default.stat(file);
    let encodes = 0;
    const cache = new ClientAssetCompression_1.ClientAssetCompression(limits, async (body) => {
        encodes++;
        return gzip(body);
    });
    const bodies = await Promise.all(Array.from({ length: 20 }, () => cache.get(file, stat, "gzip")));
    strict_1.default.equal(encodes, 1);
    strict_1.default.ok(bodies[0]);
    strict_1.default.ok(bodies.every((body) => body === bodies[0]));
    strict_1.default.equal(await cache.get(file, await promises_1.default.stat(file), "gzip"), bodies[0]);
    strict_1.default.equal(node_zlib_1.default.gunzipSync(bodies[0]).toString(), "test asset".repeat(400));
});
(0, node_test_1.test)("encoding variants remain separate and round-trip", async (t) => {
    const { write } = await fixture(t);
    const file = await write("vencord.js");
    const stat = await promises_1.default.stat(file);
    const cache = new ClientAssetCompression_1.ClientAssetCompression();
    const gzipBody = await cache.get(file, stat, "gzip");
    const brBody = await cache.get(file, stat, "br");
    const zstdBody = await cache.get(file, stat, "zstd");
    strict_1.default.deepEqual(node_zlib_1.default.gunzipSync(gzipBody), node_zlib_1.default.brotliDecompressSync(brBody));
    strict_1.default.deepEqual(node_zlib_1.default.gunzipSync(gzipBody), node_zlib_1.default.zstdDecompressSync(zstdBody));
    strict_1.default.equal(await cache.get(file, stat, "br"), brBody);
});
(0, node_test_1.test)("same-sized atomic replacement invalidates even with preserved mtime", async (t) => {
    const { write, dir } = await fixture(t);
    const file = await write("vencord.js", "A".repeat(4000));
    const stat = await promises_1.default.stat(file);
    const cache = new ClientAssetCompression_1.ClientAssetCompression();
    const first = await cache.get(file, stat, "gzip");
    const replacement = await write("replacement.js", "B".repeat(4000));
    await promises_1.default.utimes(replacement, stat.atime, stat.mtime);
    await promises_1.default.rename(replacement, node_path_1.default.join(dir, "vencord.js"));
    const second = await cache.get(file, await promises_1.default.stat(file), "gzip");
    strict_1.default.notEqual(second, first);
    strict_1.default.equal(node_zlib_1.default.gunzipSync(second).toString(), "B".repeat(4000));
});
(0, node_test_1.test)("replacements during compression cannot enter the cache", async (t) => {
    const { write } = await fixture(t);
    const file = await write("vencord.js", "A".repeat(4000));
    let replace = true;
    const cache = new ClientAssetCompression_1.ClientAssetCompression(limits, async (body) => {
        if (replace) {
            replace = false;
            const next = await write("next.js", "B".repeat(4000));
            await promises_1.default.rename(next, file);
        }
        return gzip(body);
    });
    strict_1.default.equal(await cache.get(file, await promises_1.default.stat(file), "gzip"), null);
    const current = await cache.get(file, await promises_1.default.stat(file), "gzip");
    strict_1.default.equal(node_zlib_1.default.gunzipSync(current).toString(), "B".repeat(4000));
});
(0, node_test_1.test)("entry and byte limits evict least recently used compressed bodies", async (t) => {
    const { write } = await fixture(t);
    const files = await Promise.all([write("a.js"), write("b.js"), write("c.js")]);
    const cache = new ClientAssetCompression_1.ClientAssetCompression({ ...limits, entries: 2 });
    const get = async (index) => cache.get(files[index], await promises_1.default.stat(files[index]), "gzip");
    const first = await get(0);
    const second = await get(1);
    strict_1.default.equal(await get(0), first);
    await get(2);
    strict_1.default.notEqual(await get(1), second);
    const byteCache = new ClientAssetCompression_1.ClientAssetCompression({ ...limits, bytes: first.length });
    const byteFirst = await byteCache.get(files[0], await promises_1.default.stat(files[0]), "gzip");
    await byteCache.get(files[1], await promises_1.default.stat(files[1]), "gzip");
    strict_1.default.notEqual(await byteCache.get(files[0], await promises_1.default.stat(files[0]), "gzip"), byteFirst);
});
(0, node_test_1.test)("oversized input bypasses caching and compression failures release admission", async (t) => {
    const { write } = await fixture(t);
    const file = await write("vencord.js");
    const oversized = new ClientAssetCompression_1.ClientAssetCompression({ ...limits, sourceBytes: 1 });
    strict_1.default.equal(await oversized.get(file, await promises_1.default.stat(file), "gzip"), null);
    let fail = true;
    const cache = new ClientAssetCompression_1.ClientAssetCompression({ ...limits, inflight: 1 }, async (body) => {
        if (fail) {
            fail = false;
            throw new Error("compression failed");
        }
        return gzip(body);
    });
    await strict_1.default.rejects(cache.get(file, await promises_1.default.stat(file), "gzip"), /compression failed/);
    strict_1.default.ok(await cache.get(file, await promises_1.default.stat(file), "gzip"));
});
(0, node_test_1.test)("inflight admission is bounded while requests for the same asset coalesce", async (t) => {
    const { write } = await fixture(t);
    const first = await write("a.js");
    const second = await write("b.js");
    let release;
    let started;
    const waiting = new Promise((resolve) => {
        release = resolve;
    });
    const encoding = new Promise((resolve) => {
        started = resolve;
    });
    const cache = new ClientAssetCompression_1.ClientAssetCompression({ ...limits, inflight: 1 }, async (body) => {
        started();
        await waiting;
        return gzip(body);
    });
    const stat = await promises_1.default.stat(first);
    const pending = cache.get(first, stat, "gzip");
    await encoding;
    strict_1.default.equal(await cache.get(second, await promises_1.default.stat(second), "gzip"), null);
    const joined = cache.get(first, stat, "gzip");
    release();
    strict_1.default.equal(await pending, await joined);
});
//# sourceMappingURL=ClientAssetCompression.test.js.map