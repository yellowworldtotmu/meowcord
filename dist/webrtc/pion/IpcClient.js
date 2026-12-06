"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IpcClient = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = require("node:crypto");
const promises_1 = require("node:timers/promises");
const node_net_1 = tslib_1.__importDefault(require("node:net"));
class IpcClient {
    socketPath;
    onEvent;
    onClose;
    socket;
    buffer = Buffer.alloc(0);
    pending = new Map();
    constructor(socketPath, onEvent, onClose) {
        this.socketPath = socketPath;
        this.onEvent = onEvent;
        this.onClose = onClose;
    }
    get connected() {
        return this.socket?.readyState === "open";
    }
    async connect(timeoutMs = 15000) {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
            try {
                await this.tryConnect();
                return;
            }
            catch (error) {
                if (Date.now() > deadline)
                    throw error;
                await (0, promises_1.setTimeout)(250);
            }
        }
    }
    tryConnect() {
        return new Promise((resolve, reject) => {
            const socket = node_net_1.default.createConnection(this.socketPath);
            socket.once("connect", () => {
                this.socket = socket;
                this.buffer = Buffer.alloc(0);
                socket.on("data", (chunk) => this.onData(chunk));
                socket.on("close", () => {
                    this.rejectAll(new Error("IPC connection closed"));
                    if (this.socket === socket)
                        this.socket = undefined;
                    this.onClose?.();
                });
                resolve();
            });
            socket.once("error", (error) => {
                socket.destroy();
                reject(error);
            });
        });
    }
    onData(chunk) {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        while (this.buffer.length >= 4) {
            const length = this.buffer.readUInt32BE(0);
            if (this.buffer.length < 4 + length)
                break;
            const body = this.buffer.subarray(4, 4 + length);
            this.buffer = this.buffer.subarray(4 + length);
            this.onMessage(JSON.parse(body.toString()));
        }
    }
    onMessage(message) {
        const request = message.id ? this.pending.get(message.id) : undefined;
        if (message.type === "response" && request) {
            clearTimeout(request.timeout);
            this.pending.delete(message.id);
            if (message.error)
                request.reject(new Error(message.error));
            else
                request.resolve(message.payload);
            return;
        }
        if (message.type === "ping")
            return this.write({ type: "pong", clientId: message.payload?.clientId ?? "" }, message.id, "pong");
        if (message.payload)
            this.onEvent(message.payload);
    }
    async ping(timeoutMs = 2000) {
        const started = performance.now();
        await this.request({ type: "ping", clientId: "" }, timeoutMs, "ping");
        return performance.now() - started;
    }
    request(payload, timeoutMs = 10000, type = "request") {
        return new Promise((resolve, reject) => {
            if (!this.connected) {
                reject(new Error("SFU IPC socket is not connected"));
                return;
            }
            const id = (0, node_crypto_1.randomUUID)();
            const timeout = setTimeout(() => {
                this.pending.delete(id);
                reject(new Error(`SFU IPC request ${payload.type} timed out`));
            }, timeoutMs);
            this.pending.set(id, { resolve, reject, timeout });
            this.write(payload, id, type);
        });
    }
    send(payload) {
        if (this.connected)
            this.write(payload, (0, node_crypto_1.randomUUID)());
    }
    write(payload, id, type = "request") {
        const body = Buffer.from(JSON.stringify({ id, type, payload }));
        const header = Buffer.alloc(4);
        header.writeUInt32BE(body.length);
        this.socket?.write(Buffer.concat([header, body]));
    }
    rejectAll(error) {
        for (const request of this.pending.values()) {
            clearTimeout(request.timeout);
            request.reject(error);
        }
        this.pending.clear();
    }
    close() {
        this.rejectAll(new Error("IPC connection closed"));
        this.socket?.end();
        this.socket = undefined;
    }
}
exports.IpcClient = IpcClient;
//# sourceMappingURL=IpcClient.js.map