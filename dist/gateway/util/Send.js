"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializePayload = serializePayload;
exports.Send = Send;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const util_1 = require("@spacebar/util");
const SessionResume_1 = require("./SessionResume");
const GatewayIntents_1 = require("./GatewayIntents");
const Etf_1 = require("./Etf");
const serializedData = new WeakMap();
function serializePayload(data) {
    if (data.op !== 0 || typeof data.t !== "string" || typeof data.s !== "number" || typeof data.d !== "object" || data.d === null)
        return (0, util_1.JSONStringify)(data);
    let d = serializedData.get(data.d);
    if (d === undefined)
        serializedData.set(data.d, (d = (0, util_1.JSONStringify)(data.d)));
    return `{"op":0,"t":${JSON.stringify(data.t)},"d":${d},"s":${data.s}}`;
}
async function Send(target, data, guildId) {
    const socket = (0, SessionResume_1.resolveSocket)(target);
    const filtered = (0, GatewayIntents_1.filterBotDispatch)(socket, data, guildId);
    if (!filtered)
        return;
    data = filtered;
    if (socket.pendingDispatches && data.op === 0 && data.t !== "READY" && data.t !== "READY_SUPPLEMENTAL" && data.t !== "GUILD_CREATE") {
        if (!(0, SessionResume_1.boundedDispatchPush)(socket.pendingDispatches, data, 1000, 8 * 1024 * 1024)) {
            socket.pendingDispatches = undefined;
            socket.close(4008, "Pending dispatch limit exceeded");
        }
        return;
    }
    const json = serializePayload(data);
    (0, SessionResume_1.notePayloadSize)(data, Buffer.byteLength(json));
    if (socket.readyState !== 1 && data.op === 0 && (0, SessionResume_1.bufferForResume)(socket, data))
        return;
    (0, SessionResume_1.rememberDispatch)(socket, data);
    if (process.env.WS_VERBOSE)
        console.log(`[Websocket] Outgoing message: ${JSON.stringify(data)}`);
    if (process.env.WS_DUMP) {
        const id = socket.session_id || "unknown";
        await promises_1.default.mkdir(node_path_1.default.join("dump", id), {
            recursive: true,
        });
        await promises_1.default.writeFile(node_path_1.default.join("dump", id, `${Date.now()}.out.json`), JSON.stringify(data, null, 2));
    }
    if (socket.encoding !== "json" && socket.encoding !== "etf")
        return;
    let buffer = json;
    if (socket.encoding === "etf")
        buffer = (0, Etf_1.packEtf)(JSON.parse(buffer));
    if (socket.compress === "zlib-stream")
        buffer = socket.deflate.process(buffer);
    else if (socket.compress === "zstd-stream")
        buffer = socket.zstdEncoder.process(buffer);
    return new Promise((res) => {
        if (socket.readyState === 1 && socket.bufferedAmount + (typeof buffer === "string" ? Buffer.byteLength(buffer) : buffer.byteLength) > 32 * 1024 * 1024) {
            socket.close(4008, "Outgoing dispatch limit exceeded");
            res(null);
        }
        else if (socket.readyState === 1)
            socket.send(buffer, () => res(null));
        else {
            socket.close();
            res(null);
        }
    });
}
//# sourceMappingURL=Send.js.map