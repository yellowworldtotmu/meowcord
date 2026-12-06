"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openConnections = void 0;
exports.Connection = Connection;
const ClientAddress_1 = require("../util/ClientAddress");
const gateway_1 = require("@spacebar/gateway");
const Send_1 = require("../util/Send");
const Constants_1 = require("../util/Constants");
const Heartbeat_1 = require("../util/Heartbeat");
const Close_1 = require("./Close");
const Message_1 = require("./Message");
const node_url_1 = require("node:url");
const util_1 = require("@spacebar/util");
const Compression_1 = require("../util/Compression");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const Monitoring_1 = require("../../util/monitoring/Monitoring");
const prom_client_1 = require("prom-client");
const PendingConnections_1 = require("../util/PendingConnections");
// TODO: check rate limit
// TODO: specify rate limit in config
// TODO: check msg max size
exports.openConnections = [];
const shutdownConnections = new Map();
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    for (const shutdown of Array.from(shutdownConnections.values()))
        await shutdown();
});
const openConnectionCount = Monitoring_1.Monitoring.attachMetric("spacebar_gateway_open_connection_count", new prom_client_1.Gauge({
    name: "spacebar_gateway_open_connection_count",
    help: "The total number of HTTP requests received",
    registers: [],
}));
async function Connection(socket, request) {
    exports.openConnections.push(socket);
    openConnectionCount.set(exports.openConnections.length);
    socket.on("close", () => {
        (0, PendingConnections_1.settlePendingConnection)(socket);
        shutdownConnections.delete(socket);
        const index = exports.openConnections.indexOf(socket);
        if (index !== -1)
            exports.openConnections.splice(index, 1);
        openConnectionCount.set(exports.openConnections.length);
    });
    const onShutdown = async () => {
        await (0, Send_1.Send)(socket, {
            op: Constants_1.OPCODES.Reconnect,
            s: socket.sequence++,
            d: Math.round(Math.random() * 5000),
        });
        const closeListeners = socket.listeners("close");
        for (const listener of closeListeners) {
            socket.off("close", listener);
            // noinspection JSVoidFunctionReturnValueUsed - awaiting results
            const res = listener.call(socket, 1000, Buffer.alloc(0));
            if (res)
                await res;
        }
        socket.close(1000);
    };
    if (ProcessLifecycle_1.ProcessLifecycle.state == "stopping" || ProcessLifecycle_1.ProcessLifecycle.state == "stopped")
        return await onShutdown();
    shutdownConnections.set(socket, onShutdown);
    const { forwardedFor, trustedProxies } = util_1.Config.get().security;
    const ipAddress = (0, ClientAddress_1.clientAddress)(request, forwardedFor, trustedProxies);
    socket.ipAddress = ipAddress;
    socket.userAgent = request.headers["user-agent"];
    if (!(0, PendingConnections_1.admitPendingConnection)(socket, ipAddress, util_1.Config.get().limits.gateway.pendingConnectionsPerIp))
        return socket.close(Constants_1.CLOSECODES.Rate_limited, "Too many connections are waiting to identify.");
    if (!ipAddress && util_1.Config.get().security.cdnSignatureIncludeIp) {
        console.error("Gateway connection rejected: No IP address found.");
        return socket.close(Constants_1.CLOSECODES.Decode_error, "Gateway connection rejected: IP address is required.");
    }
    if (request.headers.cookie?.split("; ").find((x) => x.startsWith("__sb_sessid="))) {
        socket.fingerprint = request.headers.cookie
            .split("; ")
            .find((x) => x.startsWith("__sb_sessid="))
            ?.split("=")[1];
    }
    //Create session ID when the connection is opened. This allows gateway dump to group the initial websocket messages with the rest of the conversation.
    socket.session_id = "TEMP_" + (0, gateway_1.genSessionId)(); //Set the session of the WebSocket object
    try {
        socket.on("close", (code, reason) => Close_1.Close.call(socket, code, reason).catch((error) => console.error("[Gateway] Connection cleanup failed", error)));
        // @ts-ignore
        socket.on("message", Message_1.Message);
        socket.on("error", (err) => console.error(`[Gateway/${socket.user_id ?? socket.ipAddress}]`, err));
        console.log(`[Gateway] New connection from ${ipAddress}, total ${this.clients.size}`);
        if (process.env.WS_LOGEVENTS)
            [
                "close",
                "error",
                "upgrade",
                //"message",
                "open",
                "ping",
                "pong",
                "unexpected-response",
            ].forEach((x) => {
                socket.on(x, (y) => console.log(x, y));
            });
        const { searchParams } = new node_url_1.URL(`http://localhost${request.url}`);
        // @ts-ignore
        socket.encoding = searchParams.get("encoding") || "json";
        if (!["json", "etf"].includes(socket.encoding)) {
            console.error(`[Gateway/${socket.ipAddress}] Unknown encoding: ${socket.encoding}`);
            return socket.close(Constants_1.CLOSECODES.Decode_error);
        }
        socket.version = Number(searchParams.get("v") ?? searchParams.get("version") ?? "8");
        if (![8, 9, 10].includes(socket.version)) {
            console.error(`[Gateway/${socket.ipAddress}] Invalid API version: ${socket.version}`);
            return socket.close(Constants_1.CLOSECODES.Invalid_API_version);
        }
        // @ts-ignore
        socket.compress = searchParams.get("compress") || "";
        if (socket.compress) {
            if (socket.compress === "zlib-stream") {
                socket.deflate = Compression_1.compressors.deflate();
            }
            else if (socket.compress === "zstd-stream") {
                socket.zstdEncoder = Compression_1.compressors.zstd();
                if (!socket.zstdEncoder)
                    return socket.close(Constants_1.CLOSECODES.Decode_error, "zstd-stream is not supported here, use zlib-stream.");
            }
            else {
                console.error(`[Gateway/${socket.user_id}] Unknown compression: ${socket.compress}`);
                return socket.close(Constants_1.CLOSECODES.Decode_error);
            }
        }
        socket.recentTransactions = [];
        socket.events = {};
        socket.member_events = {};
        socket.permissions = {};
        socket.sequence = 0;
        (0, Heartbeat_1.setHeartbeat)(socket);
        await (0, Send_1.Send)(socket, {
            op: Constants_1.OPCODES.Hello,
            d: {
                heartbeat_interval: 1000 * 30,
            },
        });
        socket.readyTimeout = setTimeout(() => socket.close(Constants_1.CLOSECODES.Session_timed_out), 1000 * 30);
    }
    catch (error) {
        console.error(error);
        return socket.close(Constants_1.CLOSECODES.Unknown_error);
    }
}
//# sourceMappingURL=Connection.js.map