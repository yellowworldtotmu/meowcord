"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebrtcServer = void 0;
const tslib_1 = require("tslib");
const node_http_1 = tslib_1.__importDefault(require("node:http"));
const ws_1 = tslib_1.__importDefault(require("ws"));
const picocolors_1 = require("picocolors");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const Monitoring_1 = require("../util/monitoring/Monitoring");
const Connection_1 = require("./events/Connection");
const DaveSession_1 = require("./dave/DaveSession");
const AfkMover_1 = require("./util/AfkMover");
const util_2 = require("./util");
const PionMediaServer_1 = require("./pion/PionMediaServer");
const federatedUpgrades = new WeakSet();
class WebrtcServer {
    ws;
    port;
    server;
    production;
    // when set there's no listener of our own: whoever owns the http server hands upgrades to handleUpgrade
    noServer;
    constructor({ port, server, production, noServer, }) {
        this.port = port;
        this.production = production || false;
        this.noServer = noServer ?? false;
        if (server)
            this.server = server;
        else {
            this.server = node_http_1.default.createServer(async (req, res) => {
                const requestUrl = new URL(`http://${req.headers.host}${req.url}`);
                if (requestUrl.pathname === "/metrics") {
                    return await Monitoring_1.Monitoring.handleRawRequest(req, res);
                }
                else
                    res.writeHead(200).end("Online");
            });
        }
        // this.server.on("upgrade", (request, socket, head) => {
        // 	if (!request.url?.includes("voice")) return;
        // 	this.ws.handleUpgrade(request, socket, head, (socket) => {
        // 		// @ts-expect-error
        // 		socket.server = this;
        // 		this.ws.emit("connection", socket, request);
        // 	});
        // });
        this.ws = new ws_1.default.Server({
            maxPayload: 1024 * 1024,
            verifyClient: ({ req }) => {
                if (this.ws.clients.size >= 2048)
                    return false;
                if (federatedUpgrades.has(req))
                    return true;
                const address = req.socket.remoteAddress;
                let connections = 0;
                for (const client of this.ws.clients) {
                    if (client.remoteAddress === address)
                        connections++;
                }
                return connections < 64;
            },
            ...(this.noServer ? { noServer: true } : { server: this.server }),
        });
        this.ws.on("connection", Connection_1.Connection);
        this.ws.on("error", console.error);
    }
    async start() {
        await Monitoring_1.Monitoring.init();
        await (0, database_1.initDatabase)();
        await util_1.Config.init();
        await (0, util_1.initEvent)();
        await util_1.JwtKeypairManager.init();
        // try to load webrtc library, if failed just don't start webrtc endpoint
        try {
            await (0, util_2.loadWebRtcLibrary)();
            await util_2.mediaServer.start(await (0, util_2.resolvePublicIp)(util_2.WRTC_PUBLIC_IP), util_2.WRTC_PORT_MIN, util_2.WRTC_PORT_MAX);
            AfkMover_1.AfkMover.start();
            DaveSession_1.DaveSession.onTransitionExecuted((roomId) => {
                for (const delay of [300, 1500])
                    setTimeout(() => {
                        for (const client of util_2.mediaServer.getClientsForRtcServer(roomId))
                            client.requestKeyframe?.();
                    }, delay);
            });
        }
        catch (e) {
            console.log(`[WebRTC] ${(0, picocolors_1.yellow)("WEBRTC disabled")}`);
            const reason = e instanceof Error ? e.message : "No WebRTC library is configured, or it failed to load or connect";
            util_1.VoiceHealth.register(async () => ({
                enabled: false,
                library: process.env.WRTC_LIBRARY ?? null,
                reason,
            }));
            return;
        }
        const startedAt = new Date().toISOString();
        const library = util_2.mediaServer instanceof PionMediaServer_1.PionMediaServer ? "pion" : (process.env.WRTC_LIBRARY ?? "unknown");
        util_1.VoiceHealth.register(async () => ({
            enabled: true,
            library,
            started_at: startedAt,
            listen: this.noServer ? "/voice on the main port" : `0.0.0.0:${this.port}`,
            ...(util_2.mediaServer instanceof PionMediaServer_1.PionMediaServer ? await util_2.mediaServer.health() : {}),
            dave_sessions: DaveSession_1.DaveSession.count(),
        }));
        if (!this.noServer && !this.server.listening) {
            this.server.listen(this.port);
            console.log(`[WebRTC] ${(0, picocolors_1.green)(`online on 0.0.0.0:${this.port}`)}`);
            await ProcessLifecycle_1.SystemdLifecycle.setStatus(`Listening on 0.0.0.0:${this.port}...`);
        }
        await ProcessLifecycle_1.ProcessLifecycle.Ready();
    }
    handleUpgrade(request, socket, head, federation) {
        if (federation)
            federatedUpgrades.add(request);
        this.ws.handleUpgrade(request, socket, head, (socket) => {
            if (federation)
                socket.federation = federation;
            this.ws.emit("connection", socket, request);
        });
    }
    async stop() {
        await ProcessLifecycle_1.ProcessLifecycle.Shutdown();
        AfkMover_1.AfkMover.stop();
        if (!this.noServer)
            this.server.close();
        await util_2.mediaServer?.stop();
        await ProcessLifecycle_1.ProcessLifecycle.Finalize();
    }
}
exports.WebrtcServer = WebrtcServer;
//# sourceMappingURL=Server.js.map