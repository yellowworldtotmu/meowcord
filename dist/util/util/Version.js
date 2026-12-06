"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRevInfoOrFail = getRevInfoOrFail;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_child_process_1 = require("node:child_process");
const picocolors_1 = require("picocolors");
function getRevInfoOrFail() {
    const rootDir = node_path_1.default.join(__dirname, "../../../");
    // sanity check
    if (!node_fs_1.default.existsSync(node_path_1.default.join(rootDir, "package.json"))) {
        console.log((0, picocolors_1.red)("Error: Cannot find package.json in root directory. Are you running from the correct location?"));
    }
    // use .rev file if it exists
    if (node_fs_1.default.existsSync(node_path_1.default.join(rootDir, ".rev"))) {
        return JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(rootDir, ".rev"), "utf-8"));
    }
    // fall back to invoking git
    try {
        const rev = (0, node_child_process_1.execSync)(`git -C "${rootDir}" rev-parse HEAD`).toString().trim();
        const lastModified = Number((0, node_child_process_1.execSync)(`git -C "${rootDir}" log -1 --format=%cd --date=unix`).toString().trim());
        return {
            rev,
            lastModified,
        };
    }
    catch (e) {
        return { rev: null, lastModified: 0 };
    }
}
//# sourceMappingURL=Version.js.map