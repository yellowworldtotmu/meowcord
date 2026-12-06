"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
process.env.DB_LOGGING = "true";
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const UnixSocketWriter_1 = require("@spacebar/util/util/ipc/writer/UnixSocketWriter");
const extensions_1 = require("@spacebar/extensions");
function getArgvOrFail(idx, message) {
    if (process.argv.length <= idx)
        throw message + "\n";
    return process.argv[idx];
}
async function main() {
    const sockDir = getArgvOrFail(2, "Usage: bun dist/send-ipc-message.js <socket dir>");
    if (!(await promises_1.default.readdir(sockDir)))
        throw `Socket directory "${sockDir}" is not a valid directory`;
    const unixWriter = new UnixSocketWriter_1.UnixSocketWriter(sockDir);
    await unixWriter.init();
    const payloadJson = await promises_1.default.readFile("/dev/stdin", "utf-8");
    const payload = JSON.parse(payloadJson);
    payload.origin ??= "send-ipc-message";
    payload.created_at ??= new Date();
    payload.transaction_id ??= process.pid.toString();
    const id = (payload.guild_id || payload.channel_id || payload.user_id || payload.session_id);
    if (!id)
        return console.error("event doesn't contain any id", payload);
    // (payload as unknown).id = id;
    await unixWriter.emit(payload);
    console.log("Emitted...");
    await (0, extensions_1.sleep)(1000);
    await unixWriter.close();
    console.log("Closed...");
}
main().then(() => console.log("meow"));
//# sourceMappingURL=send-ipc-message.js.map