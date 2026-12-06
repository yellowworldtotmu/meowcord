"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initTranslation = initTranslation;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const i18next_1 = tslib_1.__importDefault(require("i18next"));
const i18next_http_middleware_1 = tslib_1.__importDefault(require("i18next-http-middleware"));
const i18next_fs_backend_1 = tslib_1.__importDefault(require("i18next-fs-backend"));
const ASSET_FOLDER_PATH = node_path_1.default.join(__dirname, "..", "..", "..", "assets");
async function initTranslation(router) {
    const languages = node_fs_1.default.readdirSync(node_path_1.default.join(ASSET_FOLDER_PATH, "locales"));
    const namespaces = node_fs_1.default.readdirSync(node_path_1.default.join(ASSET_FOLDER_PATH, "locales", "en"));
    const ns = namespaces.filter((x) => x.endsWith(".json")).map((x) => x.slice(0, x.length - 5));
    await i18next_1.default
        .use(i18next_fs_backend_1.default)
        .use(i18next_http_middleware_1.default.LanguageDetector)
        .init({
        preload: languages,
        // debug: true,
        fallbackLng: "en",
        ns,
        backend: {
            loadPath: node_path_1.default.join(ASSET_FOLDER_PATH, "locales") + "/{{lng}}/{{ns}}.json",
        },
        load: "all",
    });
    router.use(i18next_http_middleware_1.default.handle(i18next_1.default, {}));
}
//# sourceMappingURL=Translation.js.map