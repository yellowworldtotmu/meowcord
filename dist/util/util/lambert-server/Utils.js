"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.traverseDirectory = traverseDirectory;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const DEFAULT_EXCLUDE_DIR = /^\./;
const DEFAULT_FILTER = /^([^.].*)(?<!\.d)\.(ts|js)$/;
async function traverseDirectory(options, action) {
    if (!options.filter)
        options.filter = DEFAULT_FILTER;
    if (!options.excludeDirs)
        options.excludeDirs = DEFAULT_EXCLUDE_DIR;
    const routes = node_fs_1.default.readdirSync(options.dirname);
    const promises = routes
        .sort((a, b) => Number(a.startsWith("#")) - Number(b.startsWith("#")) || (a < b ? -1 : a > b ? 1 : 0))
        .map(async (file) => {
        const path = options.dirname + file;
        const stat = node_fs_1.default.lstatSync(path);
        if (path.match(options.excludeDirs))
            return;
        if (path.match(options.filter) && stat.isFile()) {
            return action(path);
        }
        else if (options.recursive && stat.isDirectory()) {
            return traverseDirectory({ ...options, dirname: path + "/" }, action);
        }
    });
    const result = await Promise.all(promises);
    const t = result.flat();
    return t.filter((x) => x != undefined);
}
//# sourceMappingURL=Utils.js.map