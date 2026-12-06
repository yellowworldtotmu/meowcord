"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_http_1 = tslib_1.__importDefault(require("node:http"));
const node_http2_1 = tslib_1.__importDefault(require("node:http2"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const morgan_1 = tslib_1.__importDefault(require("morgan"));
const express_1 = tslib_1.__importDefault(require("express"));
const picocolors_1 = require("picocolors");
const api_1 = require("@spacebar/api");
const cdn_1 = require("@spacebar/cdn");
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const federationVoice_1 = require("@spacebar/api/util/utility/federationVoice");
const webrtc_1 = require("@spacebar/webrtc");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const Monitoring_1 = require("../util/monitoring/Monitoring");
const TestClient_1 = tslib_1.__importStar(require("./TestClient"));
const Shutdown_1 = require("./Shutdown");
const ActivityHost_1 = require("@spacebar/api/activities/ActivityHost");
const app = (0, express_1.default)();
const server = node_http_1.default.createServer();
let secureServer;
const secureSessions = new Set();
const port = Number(process.env.PORT) || 3001;
// without WRTC_WS_PORT the voice gateway shares PORT under /voice, so the whole instance is one port
const wrtcWsPort = Number(process.env.WRTC_WS_PORT) || undefined;
const production = process.env.NODE_ENV == "development" ? false : true;
server.on("request", app);
const api = new api_1.SpacebarServer({ server, port, production, app });
const cdn = new cdn_1.CDNServer({ server, port, production, app });
const gateway = new gateway_1.GatewayServer({ server, port, production, app });
const webrtc = new webrtc_1.WebrtcServer({
    server: undefined,
    port: wrtcWsPort ?? port,
    production,
    noServer: !wrtcWsPort,
});
if (!wrtcWsPort)
    gateway.upgradeRoutes.set("/voice", (request, socket, head) => webrtc.handleUpgrade(request, socket, head));
gateway.upgradeRoutes.set(util_1.HOST_VOICE_PATH, (0, federationVoice_1.hostVoiceUpgrade)(webrtc));
gateway.upgradeRoutes.set(util_1.FEDERATED_VOICE_PATH, federationVoice_1.homeVoiceUpgrade);
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    await gateway.stop();
    await cdn.stop();
    await api.stop();
    await webrtc.stop();
    server.close();
    for (const session of secureSessions)
        session.close();
    if (secureServer?.listening) {
        const listener = secureServer;
        await new Promise((resolve, reject) => listener.close((error) => (error ? reject(error) : resolve())));
    }
});
async function main() {
    await Monitoring_1.Monitoring.init();
    Monitoring_1.Monitoring.attach(app);
    app.use(ActivityHost_1.ActivityHost);
    (0, TestClient_1.TestClientAssets)(app);
    await (0, database_1.initDatabase)();
    await util_1.Config.init();
    const logRequests = process.env["LOG_REQUESTS"] != undefined;
    if (logRequests) {
        app.use((0, morgan_1.default)("combined", {
            skip: (req, res) => {
                let skip = !(process.env["LOG_REQUESTS"]?.includes(res.statusCode.toString()) ?? false);
                if (process.env["LOG_REQUESTS"]?.charAt(0) == "-")
                    skip = !skip;
                return skip;
            },
        }));
    }
    app.get("/", (req, res) => res
        .set("Cache-Control", "no-cache")
        .type("html")
        .send((0, util_1.homePage)((0, util_1.requestOrigin)(req))));
    await (0, gateway_1.clearCallStateOnStartup)();
    await new Promise((resolve) => void server.listen({ port }, () => resolve(undefined)));
    const httpsPort = Number(process.env.HTTPS_PORT) || port;
    if (process.env.TLS_CERT && process.env.TLS_KEY) {
        const bridge = (expressProto, nodeProto) => Object.create(Object.create(nodeProto, Object.getOwnPropertyDescriptors(Object.getPrototypeOf(expressProto))), Object.getOwnPropertyDescriptors(expressProto));
        const http2App = Object.create(app, {
            request: { value: bridge(app.request, node_http2_1.default.Http2ServerRequest.prototype) },
            response: { value: bridge(app.response, node_http2_1.default.Http2ServerResponse.prototype) },
        });
        const secure = node_http2_1.default.createSecureServer({
            cert: node_fs_1.default.readFileSync(process.env.TLS_CERT),
            key: node_fs_1.default.readFileSync(process.env.TLS_KEY),
            allowHTTP1: true,
        });
        secureServer = secure;
        secure.on("session", (session) => {
            secureSessions.add(session);
            session.once("close", () => secureSessions.delete(session));
        });
        secure.on("request", (req, res) => {
            if (req.httpVersionMajor !== 2)
                return app(req, res);
            req.headers.host ??= req.headers[":authority"];
            app.handle.call(http2App, req, res);
        });
        secure.on("upgrade", (req, socket, head) => server.emit("upgrade", req, socket, head));
        if (httpsPort === port) {
            const plain = server.listeners("connection")[0];
            server.removeAllListeners("connection");
            server.on("connection", (socket) => {
                socket.setTimeout(10000, () => socket.destroy());
                socket.once("data", (head) => {
                    socket.setTimeout(0);
                    socket.pause();
                    socket.unshift(head);
                    if (head[0] === 0x16)
                        secure.emit("connection", socket);
                    else
                        plain.call(server, socket);
                    process.nextTick(() => socket.resume());
                });
            });
        }
        else
            await new Promise((resolve) => void secure.listen({ port: httpsPort }, () => resolve(undefined)));
        console.log(`[Server] ${(0, picocolors_1.green)(`Serving HTTPS with HTTP/2 on port ${(0, picocolors_1.bold)(httpsPort)}`)}`);
    }
    await api.start();
    await Promise.all([cdn.start(), gateway.start(), webrtc.start()]);
    (0, TestClient_1.default)(app);
    app.use((error, req, res, next) => {
        if (res.headersSent)
            return next(error);
        const status = error instanceof URIError ? 400 : (error.status ?? error.statusCode ?? 500);
        if (status >= 500)
            console.error(`[Server] ${req.method} ${req.path}`, error);
        res.status(status >= 400 && status < 600 ? status : 500).json({
            code: 0,
            message: error instanceof URIError ? "The request URL contains a malformed escape sequence." : status >= 500 ? "500: Internal Server Error" : error.message,
        });
    });
    if (node_fs_1.default.existsSync("/proc/self/comm"))
        node_fs_1.default.writeFileSync("/proc/self/comm", `spacebar-bundle-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`);
    process.title = `sb-bundle-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`;
    console.log(`[Server] ${(0, picocolors_1.green)(`Listening on port ${(0, picocolors_1.bold)(port)}`)}`);
}
let startup;
(0, Shutdown_1.installShutdownSignals)(() => startup);
startup = main();
startup.catch(console.error);
//# sourceMappingURL=Server.js.map