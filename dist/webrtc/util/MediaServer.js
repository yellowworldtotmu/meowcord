"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSsrc = exports.loadWebRtcLibrary = exports.WRTC_PORT_MAX = exports.WRTC_PORT_MIN = exports.WRTC_PUBLIC_IP = exports.mediaServer = void 0;
const picocolors_1 = require("picocolors");
const PionMediaServer_1 = require("../pion/PionMediaServer");
exports.WRTC_PUBLIC_IP = process.env.WRTC_PUBLIC_IP ?? "127.0.0.1";
exports.WRTC_PORT_MIN = process.env.WRTC_PORT_MIN ? parseInt(process.env.WRTC_PORT_MIN) : 2000;
exports.WRTC_PORT_MAX = process.env.WRTC_PORT_MAX ? parseInt(process.env.WRTC_PORT_MAX) : 65000;
const selectedWrtcLibrary = process.env.WRTC_LIBRARY;
// could not find a way to hide stack trace from base Error object
class NoConfiguredLibraryError {
    name;
    message;
    stack;
    cause;
    constructor(message) {
        this.name = "NoConfiguredLibraryError";
        this.message = message;
    }
}
const loadWebRtcLibrary = async () => {
    try {
        if ((!selectedWrtcLibrary || selectedWrtcLibrary === "pion") && (process.env.PION_SFU_BIN || process.env.PION_SFU_IPC)) {
            exports.mediaServer = new PionMediaServer_1.PionMediaServer();
            console.log(`[WebRTC] ${(0, picocolors_1.green)("Using built-in pion SFU bridge")}`);
            return;
        }
        if (!selectedWrtcLibrary)
            throw new NoConfiguredLibraryError("No library configured in .env");
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        exports.mediaServer = new // @ts-ignore
         (await import(selectedWrtcLibrary)).default();
        console.log(`[WebRTC] ${(0, picocolors_1.green)(`Succesfully loaded ${selectedWrtcLibrary}`)}`);
        return Promise.resolve();
    }
    catch (error) {
        console.log(`[WebRTC] ${(0, picocolors_1.red)(`Failed to import ${selectedWrtcLibrary}: ${error instanceof NoConfiguredLibraryError ? error.message : error.message}`)}`);
        return Promise.reject();
    }
};
exports.loadWebRtcLibrary = loadWebRtcLibrary;
const MAX_INT32BIT = 2 ** 32;
let count = 1;
const generateSsrc = () => {
    count++;
    if (count >= MAX_INT32BIT)
        count = 1;
    return count;
};
exports.generateSsrc = generateSsrc;
//# sourceMappingURL=MediaServer.js.map