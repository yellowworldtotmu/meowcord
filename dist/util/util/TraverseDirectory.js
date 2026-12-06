"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useBundledRoutes = useBundledRoutes;
exports.registerRoutes = registerRoutes;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const lambert_server_1 = require("lambert-server");
//if we're using ts-node, use ts files instead of js
const extension = Symbol.for("ts-node.register.instance") in process ? "ts" : "js";
const DEFAULT_FILTER = new RegExp("^([^.].*)(?<!\\.d).(" + extension + ")$");
let bundledRoutes;
function useBundledRoutes(routes) {
    bundledRoutes = routes;
}
function registerRoutes(server, root, destRouter = undefined) {
    const bundled = bundledRoutes?.[node_path_1.default.basename(root)];
    if (bundled)
        return Promise.resolve(bundled.map(([file, loaded]) => server.registerRoute(root, node_path_1.default.join(root, file), destRouter, loaded)));
    return (0, lambert_server_1.traverseDirectory)({ dirname: root, recursive: true, filter: DEFAULT_FILTER }, (file) => server.registerRoute(root, file, destRouter));
}
//# sourceMappingURL=TraverseDirectory.js.map