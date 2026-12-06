"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const CACHE = node_path_1.default.join(util_1.ASSETS_FOLDER, "cache");
const COMPRESSED = process.env.CLIENT_COMPRESSED_PATH ? node_path_1.default.resolve(process.env.CLIENT_COMPRESSED_PATH) : node_path_1.default.join(util_1.ASSETS_FOLDER, "cache_compressed");
const VENCORD = node_path_1.default.join(util_1.ASSETS_FOLDER, "vencord");
const PATCHES = node_path_1.default.join(util_1.ASSETS_FOLDER, "client_patches");
const stat = (file) => promises_1.default.stat(file).catch(() => null);
const readText = (file) => promises_1.default.readFile(file, "utf8").catch(() => null);
const readJson = async (file) => {
    const text = await readText(file);
    try {
        return text ? JSON.parse(text) : null;
    }
    catch {
        return null;
    }
};
const countFiles = (dir) => promises_1.default.readdir(dir).then((files) => files.length, () => null);
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Client cache, Vencord build and patch check status",
}), async (req, res) => {
    const [indexStat, html, cacheFiles, compressedFiles, failures, misses, build, buildStat, reporter, report, reportStat, vencordStat, patches, vencordConfig] = await Promise.all([
        stat(node_path_1.default.join(CACHE, "index.html")),
        readText(node_path_1.default.join(CACHE, "index.html")),
        countFiles(CACHE),
        countFiles(COMPRESSED),
        readText(node_path_1.default.join(util_1.ASSETS_FOLDER, "cacheFailures")),
        readText(node_path_1.default.join(util_1.ASSETS_FOLDER, "cacheMisses")),
        readJson(node_path_1.default.join(VENCORD, "build.json")),
        stat(node_path_1.default.join(VENCORD, "build.json")),
        readJson(node_path_1.default.join(VENCORD, "reporter.json")),
        readJson(node_path_1.default.join(VENCORD, "report.json")),
        stat(node_path_1.default.join(VENCORD, "report.json")),
        stat(node_path_1.default.join(VENCORD, "vencord.js")),
        promises_1.default.readdir(PATCHES).then((files) => files.filter((f) => f.endsWith(".js")).sort(), () => []),
        readJson(node_path_1.default.join(util_1.ASSETS_FOLDER, "..", "client", "vencord.json")),
    ]);
    const missList = [
        ...new Set((misses ?? "")
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean)),
    ];
    const failureList = (failures ?? "")
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    const buildNumber = html?.match(/"BUILD_NUMBER":"(\d+)"/)?.[1] ?? null;
    const ours = new Set((build?.plugins ?? []).map((p) => p.toLowerCase()));
    const enabled = new Set(Object.entries(vencordConfig?.plugins ?? {}).flatMap(([name, value]) => ((typeof value === "boolean" ? value : value?.enabled) ? [name.toLowerCase()] : [])));
    const group = (plugin) => (ours.has(plugin.toLowerCase()) ? "fosscord" : enabled.has(plugin.toLowerCase()) ? "enabled" : "upstream");
    res.json({
        client: {
            enabled: util_1.Config.get().client.useTestClient,
            present: !!indexStat,
            build_number: buildNumber ? Number(buildNumber) : null,
            version_hash: html?.match(/"VERSION_HASH":"(\w+)"/)?.[1] ?? null,
            generated_at: indexStat?.mtime.toISOString() ?? null,
            files: cacheFiles,
            compressed_files: compressedFiles,
            failures: { count: failureList.length, items: failureList.slice(0, 50) },
            misses: { count: missList.length, items: missList.slice(-50).reverse() },
            patches,
        },
        vencord: {
            present: !!vencordStat,
            size: vencordStat?.size ?? null,
            commit: build?.commit ?? null,
            version: build?.version ?? null,
            plugins: build?.plugins ?? [],
            built_at: build?.builtAt ?? buildStat?.mtime.toISOString() ?? null,
            reporter_built_at: reporter?.builtAt ?? null,
        },
        patch_check: report
            ? {
                outcome: report.outcome,
                checked_at: reportStat?.mtime.toISOString() ?? null,
                seconds: report.seconds,
                build_number: report.meta?.buildNumber ?? null,
                build_hash: report.meta?.buildHash ?? null,
                bad_patches: report.badPatches.map((p) => ({ ...p, group: group(p.plugin) })),
                bad_starts: report.badStarts.map((p) => ({ ...p, group: group(p.plugin) })),
                bad_finds: report.badFinds,
                unmatched_all_patches: report.unmatchedAllPatches,
                errors: [...new Set(report.errors)],
            }
            : null,
    });
});
exports.default = router;
//# sourceMappingURL=client.js.map