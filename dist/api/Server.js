"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpacebarServer = void 0;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const morgan_1 = tslib_1.__importDefault(require("morgan"));
const Server_1 = require("lambert-server/Server");
const picocolors_1 = require("picocolors");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const SocksTransport_1 = require("../util/util/networking/SocksTransport");
const Monitoring_1 = require("../util/monitoring/Monitoring");
const middlewares_1 = require("./middlewares");
const Instance_1 = require("./util/handlers/Instance");
const activities_1 = require("./activities");
const util_2 = require("./util");
const announcementDelivery_1 = require("./util/utility/announcementDelivery");
const federation_1 = require("./util/utility/federation");
const Discovery_1 = require("./util/handlers/Discovery");
const scamGuard_1 = require("./util/utility/scamGuard");
const federationEvents_1 = require("./util/utility/federationEvents");
const federationAuthorship_1 = require("./util/utility/federationAuthorship");
const federationRelay_1 = require("./util/utility/federationRelay");
const federationVoice_1 = require("./util/utility/federationVoice");
const federationNetwork_1 = require("./util/utility/federationNetwork");
const federationMedia_1 = require("./util/utility/federationMedia");
const gifs_1 = require("@spacebar/integrations/gifs");
class SpacebarServer extends Server_1.Server {
    constructor(opts) {
        super(opts);
    }
    async mount() {
        this.app.set("json replacer", util_1.JSONReplacer);
        this.app.disable("x-powered-by");
        (0, util_1.useClientAddress)(this.app, () => util_1.Config.get().security);
        this.app.use(middlewares_1.CORS);
        this.app.use("/federation/v2", federationNetwork_1.federationGate);
        this.app.use((0, middlewares_1.BodyParser)({ inflate: true, limit: "10mb" }));
        this.app.use(middlewares_1.Authentication);
        const app = this.app;
        const api = (0, express_1.Router)({ mergeParams: true });
        await (0, middlewares_1.initRateLimits)(api);
        (0, middlewares_1.initTopLevelRateLimits)(this.app);
        await (0, middlewares_1.initTranslation)(api);
        api.use(federationRelay_1.homeRelay);
        this.routes = [
            ...(await (0, util_1.registerRoutes)(this, node_path_1.default.join(__dirname, "routes", "/"), api)),
            ...(await (0, util_1.registerRoutes)(this, node_path_1.default.join(__dirname, "routes_toplevel", "/"))),
        ].filter((r) => !!r);
        // 404 is not an error in express, so this should not be an error middleware
        // this is a fine place to put the 404 handler because its after we register the routes
        // and since its not an error middleware, our error handler below still works.
        // Emma [it/its] @ Rory& - the _ is required now, as pillarjs throw an error if you don't pass a param name now
        api.use("*_", (req, res) => {
            res.status(404).json({
                message: "Endpoint not found",
                code: 404,
                request: `${req.method} ${req.url}`,
            });
        });
        //app.use("/__development", )
        //app.use("/__internals", )
        app.use("/api/v6", api);
        app.use("/api/v7", api);
        app.use("/api/v8", api);
        app.use("/api/v9", api);
        app.use("/api/v10", api); // https://discord.com/developers/docs/change-log#api-v10
        app.use("/api", api); // allow unversioned requests
        app.use("/imageproxy/:hash/:size/:url", middlewares_1.ImageProxy);
        app.get("/external/:hash/{*path}", middlewares_1.ExternalProxy);
        app.get("/klipy/{*path}", middlewares_1.KlipyProxy);
        this.app.use(middlewares_1.ErrorHandler);
    }
    async start() {
        await Monitoring_1.Monitoring.init();
        Monitoring_1.Monitoring.attach(this.app);
        await (0, database_1.initDatabase)();
        await util_1.Config.init();
        await (0, util_1.initEvent)();
        (0, util_1.onEmitEvent)((payload) => (payload.event === "MESSAGE_CREATE" && payload.channel_id ? (0, util_2.dispatchMessagePush)(payload.data) : undefined));
        (0, util_1.onEmitEvent)(federationEvents_1.forwardEvent);
        await util_1.Email.init();
        await util_1.ConnectionConfig.init();
        await (0, Instance_1.initInstance)();
        await (0, activities_1.initEmbeddedActivities)();
        await util_1.JwtKeypairManager.init();
        util_1.FederationKey.init();
        util_1.WebAuthn.init();
        // await BcryptWorkerPool.Init(8); // TODO: make configurable
        await gifs_1.GifProviderManager.init();
        database_1.ScheduledEvents.startSweeper();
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
        await this.mount();
        await (0, util_2.recoverPendingPolls)();
        await util_1.ConnectionLoader.loadConnections();
        const outbound = (0, SocksTransport_1.outboundProxyStatus)();
        if (outbound.problem)
            console.warn((0, picocolors_1.red)(`[Network] Warning: ${outbound.problem}. See docs/self-hosting/external-services.md#hiding-the-servers-address`));
        if (logRequests)
            console.log((0, picocolors_1.red)(`Warning: Request logging is enabled! This will spam your console!\nTo disable this, unset the 'LOG_REQUESTS' environment variable!`));
        await super.start();
        (0, util_2.startThreadArchiver)();
        (0, util_2.startScheduledMessageSender)();
        (0, util_2.startMessagePurger)();
        (0, util_2.startAttachmentFileSweeper)();
        (0, util_2.startImageFileSweeper)();
        (0, util_2.startCloudUploadSweeper)();
        (0, announcementDelivery_1.startAnnouncementDeliveryWorker)();
        (0, federation_1.startFederation)();
        (0, Discovery_1.startDiscoveryIndexer)();
        (0, scamGuard_1.startScamListRefresh)();
        (0, federationEvents_1.startFederationDelivery)();
        (0, federationAuthorship_1.authorshipCutoff)().catch((error) => console.warn("[Federation] Could not record when signed authorship started:", error.message));
        (0, federationVoice_1.startFederatedVoice)();
        (0, federationMedia_1.setRemoteLookup)(async (local_id) => {
            const row = await database_1.FederatedObject.findOne({ where: { local_id }, select: { canonical: true, instance: true } });
            return row ? { instance: row.instance, remoteId: row.canonical } : null;
        });
        (0, federationMedia_1.setInstanceResolver)(async (id) => ((await (0, federationNetwork_1.trustFor)(id)) ? { id, url: (0, federationNetwork_1.instanceBaseUrl)(id) } : null));
        database_1.GuildInsights.startRollups();
        await ProcessLifecycle_1.SystemdLifecycle.setStatus(`Listening on ${this.options.host}:${this.options.port}...`);
        await ProcessLifecycle_1.ProcessLifecycle.Ready();
    }
}
exports.SpacebarServer = SpacebarServer;
//# sourceMappingURL=Server.js.map