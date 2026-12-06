"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Message = Message;
const tslib_1 = require("tslib");
const Constants_1 = require("../util/Constants");
const Etf_1 = require("../util/Etf");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const json_bigint_1 = tslib_1.__importDefault(require("json-bigint"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const ws_1 = tslib_1.__importDefault(require("ws"));
const opcodes_1 = tslib_1.__importDefault(require("../opcodes"));
const instanceOf_1 = require("../opcodes/instanceOf");
const schemas_1 = require("@spacebar/schemas");
const lambert_server_1 = require("lambert-server");
const bigIntJson = (0, json_bigint_1.default)({ storeAsString: true });
function jsonSafe(value) {
    if (typeof value === "bigint")
        return value.toString();
    if (Array.isArray(value))
        return value.map(jsonSafe);
    if (value && typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null))
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, jsonSafe(v)]));
    return value;
}
const CommandWindow = 60_000;
const CommandLimit = 120;
const FrameLimit = 240;
const UnauthenticatedOpcodes = new Set([Constants_1.OPCODES.Heartbeat, Constants_1.OPCODES.Identify, Constants_1.OPCODES.Resume, Constants_1.OPCODES.SetQoS]);
const AuthenticatingOpcodes = new Set([Constants_1.OPCODES.Identify, Constants_1.OPCODES.Resume]);
async function Message(buffer) {
    let data;
    const frameTime = Date.now();
    if (!this.frameWindow || frameTime - this.frameWindow.start >= CommandWindow)
        this.frameWindow = { start: frameTime, count: 0 };
    if (++this.frameWindow.count > FrameLimit)
        return this.close(Constants_1.CLOSECODES.Rate_limited, "Rate limited.");
    try {
        if ((Buffer.isBuffer(buffer) && buffer[0] === 123) || // ASCII 123 = `{`. Bad check for JSON
            typeof buffer === "string") {
            data = bigIntJson.parse(buffer.toString());
        }
        else if (this.encoding === "json" && Buffer.isBuffer(buffer)) {
            data = bigIntJson.parse(buffer.toString("utf8"));
        }
        else if (this.encoding === "etf" && Buffer.isBuffer(buffer)) {
            try {
                data = jsonSafe((0, Etf_1.unpackEtf)(buffer));
            }
            catch {
                console.error(`[Gateway/${this.user_id ?? this.ipAddress}] Failed to decode ETF payload`);
                return this.close(Constants_1.CLOSECODES.Decode_error);
            }
        }
        else {
            console.error(`[Gateway/${this.user_id ?? this.ipAddress}] Unknown payload format`);
            return this.close(Constants_1.CLOSECODES.Decode_error);
        }
        instanceOf_1.check.call(this, schemas_1.PayloadSchema, data);
    }
    catch {
        if (this.readyState === ws_1.default.OPEN)
            this.close(Constants_1.CLOSECODES.Decode_error);
        return;
    }
    let ownsAuthentication = false;
    try {
        if (process.env.WS_VERBOSE)
            console.log(`[Websocket] Incomming message: ${JSON.stringify(data)}`);
        if (process.env.WS_DUMP) {
            const id = this.session_id || "unknown";
            await promises_1.default.mkdir(node_path_1.default.join("dump", id), { recursive: true });
            await promises_1.default.writeFile(node_path_1.default.join("dump", id, `${Date.now()}.in.json`), JSON.stringify(data, null, 2));
            if (!this.session_id)
                console.log(`[Gateway/${this.user_id ?? this.ipAddress}] Unknown session id, dumping to unknown folder`);
        }
        if (data.op !== Constants_1.OPCODES.Heartbeat && data.op !== Constants_1.OPCODES.SetQoS) {
            const now = Date.now();
            if (!this.commandWindow || now - this.commandWindow.start >= CommandWindow)
                this.commandWindow = { start: now, count: 0 };
            if (++this.commandWindow.count > CommandLimit)
                return this.close(Constants_1.CLOSECODES.Rate_limited, "Rate limited.");
        }
        if (!this.user_id && !UnauthenticatedOpcodes.has(data.op))
            return this.close(Constants_1.CLOSECODES.Not_authenticated, "Not authenticated.");
        if (AuthenticatingOpcodes.has(data.op)) {
            if (this.authenticating || this.user_id)
                return this.close(Constants_1.CLOSECODES.Already_authenticated, "Already authenticated.");
            this.authenticating = true;
            ownsAuthentication = true;
        }
        const OPCodeHandler = opcodes_1.default[data.op];
        if (!OPCodeHandler) {
            console.error(`[Gateway/${this.user_id ?? this.ipAddress}] Unknown opcode`, data.op);
            // TODO: if all opcodes are implemented comment this out:
            // this.close(CLOSECODES.Unknown_opcode);
            return;
        }
        return await OPCodeHandler.call(this, data);
    }
    catch (error) {
        console.error(`[Gateway/${this.user_id ?? this.ipAddress}] Error: Op ${data.op}`, error);
        let message;
        if (error instanceof lambert_server_1.HTTPError)
            message = error.message;
        if (data.op === 2 && error instanceof lambert_server_1.HTTPError && error.code >= 400 && error.code < 500)
            return this.close(Constants_1.CLOSECODES.Authentication_failed, "Authentication failed.");
        // if (!this.CLOSED && this.CLOSING)
        return this.close(Constants_1.CLOSECODES.Unknown_error, message ?? `Error while handling opcode ${data.op}`);
    }
    finally {
        if (ownsAuthentication)
            this.authenticating = false;
    }
}
//# sourceMappingURL=Message.js.map