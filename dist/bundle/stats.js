"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initStats = initStats;
const tslib_1 = require("tslib");
const node_os_1 = tslib_1.__importDefault(require("node:os"));
const node_fs_1 = require("node:fs");
const picocolors_1 = require("picocolors");
function initStats() {
    console.log(`[Path] Running in ${process.cwd()}`);
    console.log(`[Path] Running from ${__dirname}`);
    try {
        console.log(`[CPU] ${node_os_1.default.cpus()[0].model} (x${node_os_1.default.cpus().length})`);
    }
    catch {
        console.log("[CPU] Failed to get CPU model!");
    }
    console.log(`[System] ${node_os_1.default.platform()} ${node_os_1.default.release()} ${node_os_1.default.arch()}`);
    if (node_os_1.default.platform() == "linux") {
        try {
            const osReleaseLines = (0, node_fs_1.readFileSync)("/etc/os-release", "utf8").split("\n");
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            //@ts-ignore
            const osRelease = {};
            for (const line of osReleaseLines) {
                if (!line)
                    continue;
                const [key, value] = line.match(/(.*?)="?([^"]*)"?/).slice(1);
                osRelease[key] = value;
            }
            console.log(`[System]\x1b[${osRelease.ANSI_COLOR}m ${osRelease.NAME ?? "Unknown"} ${osRelease.VERSION ?? "Unknown"} (${osRelease.BUILD_ID ?? "No build ID"})\x1b[0m`);
        }
        catch (e) {
            console.log("[System] Unknown Linux distribution (missing /etc/os-release)");
            console.log(e);
        }
    }
    console.log(`[Process] Running with PID: ${process.pid}`);
    if (process.getuid && process.getuid() === 0) {
        console.warn((0, picocolors_1.red)(`[Process] Warning Spacebar is running as root, this highly discouraged and might expose your system vulnerable to attackers.` +
            `Please run Spacebar as a user without root privileges.`));
    }
}
//# sourceMappingURL=stats.js.map