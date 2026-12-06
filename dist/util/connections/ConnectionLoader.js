"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectionLoader = void 0;
exports.useBundledConnections = useBundledConnections;
const tslib_1 = require("tslib");
const util_1 = require("@spacebar/util");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const ConnectionConfig_1 = require("./ConnectionConfig");
const ConnectionStore_1 = require("./ConnectionStore");
const picocolors_1 = require("picocolors");
const root = node_path_1.default.join(__dirname, "..", "..", "connections");
let connectionsLoaded = false;
let bundledConnections;
function useBundledConnections(modules) {
    bundledConnections = modules;
}
class ConnectionLoader {
    static async loadConnections() {
        if (connectionsLoaded)
            return;
        await ConnectionConfig_1.ConnectionConfig.init();
        const modules = bundledConnections ??
            node_fs_1.default
                .readdirSync(root)
                .filter((x) => {
                try {
                    node_fs_1.default.readdirSync(node_path_1.default.join(root, x));
                    return true;
                }
                catch (e) {
                    return false;
                }
            })
                .map((x) => require(node_path_1.default.resolve(node_path_1.default.join(root, x))));
        modules.forEach((module) => {
            const mod = new module.default();
            ConnectionStore_1.ConnectionStore.connections.set(mod.id, mod);
            mod.init();
            console.log(`[Connections] Loaded connection '${mod.id}' (${mod.friendlyName}) -`, mod.settings.enabled ? (0, picocolors_1.greenBright)("enabled") : (0, picocolors_1.redBright)("disabled"));
            if (mod.settings.enabled && !mod.isConfigured) {
                console.log(`[Connections/${mod.id}] Connection is enabled, but not configured! Users will not be able to successfully link with ${mod.friendlyName}!`);
                if (mod.requiredScopes.length > 0) {
                    console.log(`[Connections/${mod.id}] Configuring this connection requires setting scopes, or has additional requirements:`);
                    for (const scope in mod.requiredScopes)
                        console.log(`[Connections/${mod.id}]   - ${scope}`);
                    console.log(`[Connections/${mod.id}] You can obtain the required credentials here: ${mod.setupUrl}`);
                }
            }
        });
        connectionsLoaded = true;
    }
    static getConnectionConfig(id, defaults) {
        let cfg = ConnectionConfig_1.ConnectionConfig.get()[id];
        if (defaults) {
            if (cfg)
                cfg = Object.assign({}, defaults, cfg);
            else {
                cfg = defaults;
                this.setConnectionConfig(id, cfg).catch((e) => console.error(`[Connections/ERROR] Failed to set default config for '${id}'!`, e));
            }
        }
        // if (!cfg)
        // 	console.log(
        // 		`[ConnectionConfig/WARN] Getting connection settings for '${id}' returned null! (Did you forget to add settings?)`,
        // 	);
        if (cfg && typeof cfg === "object") {
            return new Proxy(cfg, {
                get(target, property, receiver) {
                    if (property === "enabled" && !util_1.Config.get().externalRequests.thirdParty)
                        return false;
                    return Reflect.get(target, property, receiver);
                },
            });
        }
        return cfg;
    }
    static async setConnectionConfig(id, config) {
        if (!config)
            console.warn(`[Connections/WARN] ${id} tried to set config=null!`);
        await ConnectionConfig_1.ConnectionConfig.set({
            [id]: Object.assign({}, ConnectionConfig_1.ConnectionConfig.get()[id] || {}, config),
        });
    }
}
exports.ConnectionLoader = ConnectionLoader;
//# sourceMappingURL=ConnectionLoader.js.map