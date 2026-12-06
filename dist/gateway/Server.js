"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GatewayServer = void 0;
const tslib_1 = require("tslib");
const node_http_1 = tslib_1.__importDefault(require("node:http"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const morgan_1 = tslib_1.__importDefault(require("morgan"));
const picocolors_1 = require("picocolors");
const ws_1 = tslib_1.__importDefault(require("ws"));
const lambert_server_1 = require("lambert-server");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const Monitoring_1 = require("../util/monitoring/Monitoring");
const Connection_1 = require("./events/Connection");
const RemoteAuth_1 = require("./events/RemoteAuth");
const util_2 = require("./util");
const api_1 = require("@spacebar/api");
class GatewayServer extends lambert_server_1.Server {
    ws;
    remoteAuth;
    // websocket paths served by something else sharing this http server (e.g. the voice gateway in the bundle)
    upgradeRoutes = new Map();
    constructor(options) {
        super(options);
        this.http ??= node_http_1.default.createServer(this.app);
        this.http.on("upgrade", (request, socket, head) => {
            for (const [prefix, handle] of this.upgradeRoutes)
                if (request.url === prefix || request.url?.startsWith(`${prefix}/`) || request.url?.startsWith(`${prefix}?`))
                    return handle(request, socket, head);
            if (request.url?.startsWith("/remote-auth"))
                return this.remoteAuth.handleUpgrade(request, socket, head, (socket) => {
                    (0, RemoteAuth_1.RemoteAuthConnection)(socket, request);
                });
            this.ws.handleUpgrade(request, socket, head, (socket) => {
                this.ws.emit("connection", socket, request);
            });
        });
        this.remoteAuth = new ws_1.default.Server({ maxPayload: 4096, noServer: true });
        this.ws = new ws_1.default.Server({
            maxPayload: 16384,
            noServer: true,
        });
        this.ws.on("connection", Connection_1.Connection);
        this.ws.on("error", console.error);
    }
    async start() {
        await Monitoring_1.Monitoring.init();
        Monitoring_1.Monitoring.attach(this.app);
        await (0, database_1.initDatabase)();
        await util_1.Config.init();
        await (0, util_1.initEvent)();
        // temporary fix
        await (0, util_2.cleanupOnStartup)();
        (0, util_2.startPresenceSweep)();
        await util_1.JwtKeypairManager.init();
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
        this.app.set("json replacer", util_1.JSONReplacer);
        this.app.disable("x-powered-by");
        (0, util_1.useClientAddress)(this.app, () => util_1.Config.get().security);
        this.app.use(api_1.CORS);
        this.app.use((0, api_1.BodyParser)({ inflate: true, limit: "10mb" }));
        this.app.use(api_1.Authentication);
        this.routes = (await (0, util_1.registerRoutes)(this, node_path_1.default.join(__dirname, "routes", "/"))).filter((r) => !!r);
        this.app.get("/", (req, res) => res.status(200).send("Online"));
        this.app.use(api_1.ErrorHandler);
        if (logRequests)
            console.log((0, picocolors_1.red)(`Warning: Request logging is enabled! This will spam your console!\nTo disable this, unset the 'LOG_REQUESTS' environment variable!`));
        await super.start();
        await ProcessLifecycle_1.SystemdLifecycle.setStatus(`Listening on ${this.options.host}:${this.options.port}...`);
        await ProcessLifecycle_1.ProcessLifecycle.Ready();
    }
    async stop() {
        const presence = (0, util_2.stopPresenceSweep)();
        await ProcessLifecycle_1.ProcessLifecycle.Shutdown();
        await presence;
        this.ws.clients.forEach((x) => x.close());
        this.ws.close();
        this.http.close();
        await ProcessLifecycle_1.ProcessLifecycle.Finalize();
    }
}
exports.GatewayServer = GatewayServer;
//# sourceMappingURL=Server.js.map