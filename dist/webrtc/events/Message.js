"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMessage = onMessage;
const tslib_1 = require("tslib");
const gateway_1 = require("@spacebar/gateway");
const opcodes_1 = tslib_1.__importDefault(require("../opcodes"));
const util_1 = require("../util");
async function onMessage(buffer, isBinary) {
    if (this.readyState !== 1)
        return;
    const now = Date.now();
    if (!this.commandWindow || now - this.commandWindow.start >= 10000)
        this.commandWindow = { start: now, count: 0 };
    if (++this.commandWindow.count > (this.user_id ? 200 : 10))
        return this.close(4008, "Command rate exceeded");
    try {
        const data = isBinary ? { op: buffer[0], d: buffer.subarray(1) } : JSON.parse(buffer.toString());
        if (!Number.isInteger(data?.op))
            return this.close(gateway_1.CLOSECODES.Decode_error);
        if (this.federation && !isBinary && data.d !== undefined && ![util_1.VoiceOPCodes.HEARTBEAT, util_1.VoiceOPCodes.SELECT_PROTOCOL].includes(data.op))
            data.d = await this.federation.incoming(data.d);
        if (![util_1.VoiceOPCodes.IDENTIFY, util_1.VoiceOPCodes.RESUME, util_1.VoiceOPCodes.HEARTBEAT].includes(data.op) && !this.user_id)
            return this.close(gateway_1.CLOSECODES.Not_authenticated);
        if (this.user_id && [util_1.VoiceOPCodes.IDENTIFY, util_1.VoiceOPCodes.RESUME].includes(data.op))
            return this.close(4005, "Already authenticated");
        const OPCodeHandler = opcodes_1.default[data.op];
        if (!OPCodeHandler) {
            return this.close(gateway_1.CLOSECODES.Unknown_opcode);
        }
        if (![util_1.VoiceOPCodes.HEARTBEAT, util_1.VoiceOPCodes.SPEAKING].includes(data.op)) {
            console.log(`[WebRTC] Opcode ${util_1.VoiceOPCodes[data.op]}`);
        }
        await OPCodeHandler.call(this, data);
        if ([util_1.VoiceOPCodes.IDENTIFY, util_1.VoiceOPCodes.RESUME].includes(data.op) && this.user_id && this.readyState === 1)
            clearTimeout(this.authenticationTimeout);
    }
    catch (error) {
        console.error("[WebRTC] error", error);
        this.close(gateway_1.CLOSECODES.Decode_error);
    }
}
//# sourceMappingURL=Message.js.map