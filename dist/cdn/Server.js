"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CDNServer = void 0;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const morgan_1 = tslib_1.__importDefault(require("morgan"));
const Server_1 = require("lambert-server/Server");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const Monitoring_1 = require("../util/monitoring/Monitoring");
const guild_profiles_1 = tslib_1.__importDefault(require("./routes/guild-profiles"));
const storageOwnership_1 = require("./util/storageOwnership");
const util_2 = require("./util");
const node_fs_1 = require("node:fs");
const ErrorHandler_1 = require("@spacebar/cdn/util/ErrorHandler");
class CDNServer extends Server_1.Server {
    constructor(options) {
        super(options);
    }
    async start() {
        await Monitoring_1.Monitoring.init();
        Monitoring_1.Monitoring.attach(this.app);
        await (0, database_1.initDatabase)();
        await util_1.Config.init();
        await util_1.JwtKeypairManager.init();
        await util_2.storage.initialize();
        this.migrateAttachments().then((_) => console.log("[CDN] Successfully migrated attachments"), (_) => console.log("[CDN] Attachment migration failed"));
        const logRequests = process.env["LOG_REQUESTS"] != undefined;
        if (logRequests && !this.options.app) {
            this.app.use((0, morgan_1.default)("combined", {
                skip: (req, res) => {
                    let skip = !(process.env["LOG_REQUESTS"]?.includes(res.statusCode.toString()) ?? false);
                    if (process.env["LOG_REQUESTS"]?.charAt(0) == "-")
                        skip = !skip;
                    return skip;
                },
            }));
        }
        (0, util_1.useClientAddress)(this.app, () => util_1.Config.get().security);
        this.app.disable("x-powered-by");
        this.app.use(middlewares_1.CORS);
        this.app.use(middlewares_1.Authentication);
        this.app.use((req, _res, next) => {
            const actor = req.headers["x-storage-principal"];
            if (typeof actor === "string" && (0, util_1.isRequestSignature)(req.headers.signature))
                return storageOwnership_1.storageOwnership.run(actor, () => next());
            return next();
        });
        this.app.use((0, middlewares_1.BodyParser)({ inflate: true, limit: "10mb" }));
        const routesFolder = node_path_1.default.join(__dirname, "routes");
        const publicPrefixes = (0, node_fs_1.readdirSync)(routesFolder, { withFileTypes: true })
            .map((entry) => entry.name.replace(/\.(js|ts)$/, ""))
            .filter((name) => !name.endsWith(".map") && !name.endsWith(".d") && !name.startsWith("_") && !name.startsWith("federation-") && name !== "ping")
            .sort()
            .map((name) => `/${name}`);
        this.app.use([...new Set(publicPrefixes), "/guilds/:guild_id/users/:user_id/avatars", "/guilds/:guild_id/users/:user_id/banners"], util_2.cdnResponseSafety);
        await (0, util_1.registerRoutes)(this, node_path_1.default.join(__dirname, "routes/"));
        this.app.use("/guilds/:guild_id/users/:user_id/avatars", guild_profiles_1.default);
        if (process.env.LOG_ROUTES !== "false")
            console.log("[Server] Route /guilds/:guild_id/users/:user_id/avatars registered");
        this.app.use("/guilds/:guild_id/users/:user_id/banners", guild_profiles_1.default);
        if (process.env.LOG_ROUTES !== "false")
            console.log("[Server] Route /guilds/:guild_id/users/:user_id/banners registered");
        this.app.use(ErrorHandler_1.ErrorHandler);
        await super.start();
        await ProcessLifecycle_1.SystemdLifecycle.setStatus(`Listening on ${this.options.host}:${this.options.port}...`);
        await ProcessLifecycle_1.ProcessLifecycle.Ready();
    }
    async migrateAttachments() {
        if (await util_2.storage.exists(".mig_complete.attachments1"))
            return;
        for await (const attachment of await database_1.Attachment.createQueryBuilder("attachments").where("message_id is not null").select().stream()) {
            const oldPath = `attachments/${attachment.attachments_channel_id}/${attachment.attachments_id}/${attachment.attachments_filename}`;
            const newPath = `attachments/${attachment.attachments_channel_id}/${attachment.attachments_message_id}/${attachment.attachments_filename}`;
            if (!(await util_2.storage.exists(oldPath))) {
                console.log(`[CDN/Attachments] Attachment migration: could not find old path, skipping migration: ` + oldPath);
                continue;
            }
            await util_2.storage.move(oldPath, newPath);
        }
        await util_2.storage.set(".mig_complete.attachments1", Buffer.from([1]));
    }
    async stop() {
        await ProcessLifecycle_1.ProcessLifecycle.Shutdown();
        await ProcessLifecycle_1.ProcessLifecycle.Finalize();
        return super.stop();
    }
}
exports.CDNServer = CDNServer;
//# sourceMappingURL=Server.js.map