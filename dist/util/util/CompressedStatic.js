"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compressedStatic = compressedStatic;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const ClientAssetCompression_1 = require("../../bundle/ClientAssetCompression");
const cache = new ClientAssetCompression_1.ClientAssetCompression({
    bytes: 32 * 1024 * 1024,
    entries: 64,
    sourceBytes: 8 * 1024 * 1024,
    inflight: 4,
});
const compressible = /\.(?:js|css|json|svg|wasm)$/i;
function compressedStatic(directory) {
    const root = node_path_1.default.resolve(directory);
    return async (req, res, next) => {
        if (!["GET", "HEAD"].includes(req.method))
            return next();
        let pathname;
        try {
            pathname = decodeURIComponent(req.path);
        }
        catch {
            return next();
        }
        if (!compressible.test(pathname) || pathname.includes("\\") || pathname.includes("\0") || pathname.split("/").some((part) => part.startsWith(".")))
            return next();
        const source = node_path_1.default.resolve(root, `.${pathname}`);
        if (!source.startsWith(`${root}${node_path_1.default.sep}`))
            return next();
        try {
            const stat = await promises_1.default.stat(source).catch(() => null);
            if (!stat?.isFile() || stat.size < 1024)
                return next();
            const [realRoot, realSource] = await Promise.all([promises_1.default.realpath(root), promises_1.default.realpath(source)]);
            if (!realSource.startsWith(`${realRoot}${node_path_1.default.sep}`))
                return void res.sendStatus(403);
            res.vary("Accept-Encoding");
            if (req.headers.range || !req.headers["accept-encoding"])
                return next();
            const encoding = req.acceptsEncodings("br", "gzip", "identity");
            if (!encoding)
                return void res.status(406).end();
            if (encoding !== "br" && encoding !== "gzip")
                return next();
            const body = await cache.get(source, stat, encoding);
            if (!body) {
                if (req.acceptsEncodings("identity"))
                    return next();
                return void res.status(503).set("Retry-After", "1").end();
            }
            res.set({
                "Cache-Control": "no-cache",
                "Content-Encoding": encoding,
                ETag: `W/"${(0, node_crypto_1.createHash)("sha256").update((0, ClientAssetCompression_1.clientAssetVersion)(stat)).digest("hex")}-${encoding}"`,
                "Content-Length": String(body.length),
            });
            res.type(node_path_1.default.extname(source));
            if (req.fresh) {
                res.removeHeader("Content-Length");
                res.removeHeader("Content-Encoding");
                return void res.status(304).end();
            }
            if (req.method === "HEAD")
                return void res.end();
            res.end(body);
        }
        catch (error) {
            next(error);
        }
    };
}
//# sourceMappingURL=CompressedStatic.js.map