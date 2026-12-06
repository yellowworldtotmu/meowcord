"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Server = void 0;
const tslib_1 = require("tslib");
const express_1 = tslib_1.__importDefault(require("express"));
class Server {
    app;
    http;
    options;
    routes;
    constructor(opts) {
        if (!opts)
            opts = {};
        if (!opts.port)
            opts.port = 8080;
        if (!opts.host)
            opts.host = "0.0.0.0";
        if (opts.production == null)
            opts.production = false;
        if (opts.serverInitLogging == null)
            opts.serverInitLogging = true;
        if (opts.server)
            this.http = opts.server;
        this.options = opts;
        if (opts.app)
            this.app = opts.app;
        else
            this.app = (0, express_1.default)();
    }
    async start() {
        const server = this.http || this.app;
        if (!server.listening) {
            await new Promise((res) => {
                this.http = server.listen(this.options.port, () => res());
            });
            if (this.options.serverInitLogging)
                console.log(`[Server] started on ${this.options.host}:${this.options.port}`);
        }
    }
    registerRoute(root, file, destRouter = undefined, loaded) {
        if (root.endsWith("/") || root.endsWith("\\"))
            root = root.slice(0, -1); // removes slash at the end of the root dir
        let path = file.replace(root, ""); // remove root from path and
        path = path.split(".").slice(0, -1).join("."); // trancate .js/.ts file extension of path
        path = path.replaceAll("#", ":").replaceAll("!", "?").replaceAll("\\", "/");
        // special handling for percent encoded path params (eg. path parts that start with "."->"%2E")
        // neither eslint, typescript nor this code is compatible with just having a "."
        path = path.replaceAll(/%[A-Za-z0-9]{2}/g, (match) => decodeURIComponent(match));
        if (path.endsWith("/index"))
            path = path.slice(0, -6); // delete index from path
        if (!path.length)
            path = "/"; // first root index.js file must have a / path
        try {
            let router = loaded ?? require(file);
            if (router.router)
                router = router.router;
            if (router.default)
                router = router.default;
            if (!router || router?.prototype?.constructor?.name !== "router")
                throw `File doesn't export any default router`;
            (destRouter ?? this.app).use(path, 
            // TODO: I wish this middleware wasn't nessecary to preserve base path param names for monitoring...
            (_, res, next) => {
                res.locals.lambertRouteBase = path;
                next();
            }, router);
            if (this.options.serverInitLogging && process.env.LOG_ROUTES !== "false")
                console.log(`[Server] Route ${path} registered`);
            return router;
        }
        catch (error) {
            const err = new Error(`[Server] Failed to register route ${path}: ${error}`);
            err.stack = (err.stack ?? "") + "\n  Inner exception: " + error.stack.replaceAll("/:", "/index.ts:");
            console.error(err);
        }
    }
    stop() {
        return new Promise((res) => void this.http.close(() => res()));
    }
}
exports.Server = Server;
//# sourceMappingURL=Server.js.map