"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestClientAssets = TestClientAssets;
exports.default = TestClient;
const tslib_1 = require("tslib");
const express_1 = tslib_1.__importDefault(require("express"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_vm_1 = tslib_1.__importDefault(require("node:vm"));
const node_zlib_1 = tslib_1.__importDefault(require("node:zlib"));
const node_crypto_1 = require("node:crypto");
const promises_1 = require("node:stream/promises");
const ClientAssetCompression_1 = require("./ClientAssetCompression");
const ClientHtml_1 = require("./ClientHtml");
const BrandMarkup_1 = require("../util/util/BrandMarkup");
const MobileBundle_1 = require("./MobileBundle");
const CompressedStatic_1 = require("../util/util/CompressedStatic");
const util_1 = require("@spacebar/api/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const util_2 = require("@spacebar/util");
const ASSET_FOLDER_PATH = node_path_1.default.join(__dirname, "..", "..", "assets");
const CACHE_PATH = node_path_1.default.join(ASSET_FOLDER_PATH, "cache");
const COMPRESSED_PATH = process.env.CLIENT_COMPRESSED_PATH ? node_path_1.default.resolve(process.env.CLIENT_COMPRESSED_PATH) : node_path_1.default.join(ASSET_FOLDER_PATH, "cache_compressed");
const PATCH_PATH = node_path_1.default.join(ASSET_FOLDER_PATH, "client_patches");
const VENCORD_PATH = node_path_1.default.join(ASSET_FOLDER_PATH, "vencord");
const VENCORD_SCRIPT = node_path_1.default.join(VENCORD_PATH, "vencord.js");
const UPSTREAM = "https://discord.com";
const DEVELOPMENT = process.env.NODE_ENV === "development";
const HASHED = /(?:^|[.-])[0-9a-f]{8,32}\.\w+$/;
const COMPRESSIBLE = /\.(js|css|json|svg|wasm)$/;
const PRECOMPRESSED = { br: "br", gzip: "gz" };
const acceptedEncodings = (header = "") => {
    const weights = new Map();
    for (const part of header.toLowerCase().split(",")) {
        const [name, ...params] = part.split(";").map((x) => x.trim());
        const q = params.find((x) => x.startsWith("q="));
        if (name)
            weights.set(name, q ? Number(q.slice(2)) : 1);
    }
    const weight = (encoding) => weights.get(encoding) ?? weights.get("*") ?? 0;
    return ["br", "zstd", "gzip"].filter((x) => weight(x) > 0).sort((a, b) => weight(b) - weight(a));
};
const compressor = (encoding) => {
    if (encoding === "zstd")
        return node_zlib_1.default.createZstdCompress({ params: { [node_zlib_1.default.constants.ZSTD_c_compressionLevel]: 6 } });
    if (encoding === "br")
        return node_zlib_1.default.createBrotliCompress({ params: { [node_zlib_1.default.constants.BROTLI_PARAM_QUALITY]: 5 } });
    return node_zlib_1.default.createGzip({ level: 6 });
};
const vencordCompression = new ClientAssetCompression_1.ClientAssetCompression();
const stat = (file) => node_fs_1.default.promises.stat(file).catch(() => null);
const serveAsset = async (req, res, next, root, precompressed) => {
    const file = req.params.file;
    if (!/^\w[\w.-]*$/.test(file))
        return next();
    const source = node_path_1.default.join(root, file);
    const sourceStat = await stat(source);
    if (!sourceStat?.isFile())
        return next();
    res.set("Cache-Control", DEVELOPMENT || !precompressed || !HASHED.test(file) ? "no-cache" : "public, max-age=31536000, immutable");
    res.set("Access-Control-Allow-Origin", "*");
    if (!COMPRESSIBLE.test(file))
        return res.sendFile(source, { cacheControl: false, dotfiles: "allow" });
    res.vary("Accept-Encoding");
    res.type(node_path_1.default.extname(file));
    const encodings = acceptedEncodings(req.headers["accept-encoding"]);
    for (const encoding of precompressed ? encodings : []) {
        if (!PRECOMPRESSED[encoding])
            continue;
        const compressed = node_path_1.default.join(COMPRESSED_PATH, `${file}.${PRECOMPRESSED[encoding]}`);
        const compressedStat = await stat(compressed);
        if (!compressedStat || compressedStat.mtimeMs < Math.floor(sourceStat.mtimeMs))
            continue;
        res.set("Content-Encoding", encoding);
        return res.sendFile(compressed, {
            cacheControl: false,
            acceptRanges: false,
            dotfiles: "allow",
        });
    }
    if (!encodings.length || sourceStat.size < 1024)
        return res.sendFile(source, { cacheControl: false, dotfiles: "allow" });
    res.set("Content-Encoding", encodings[0]);
    res.set("ETag", `W/"${sourceStat.size.toString(16)}-${(0, node_crypto_1.createHash)("sha1").update((0, ClientAssetCompression_1.clientAssetVersion)(sourceStat)).digest("hex")}-${encodings[0]}"`);
    res.set("Last-Modified", sourceStat.mtime.toUTCString());
    if (req.fresh)
        return res.status(304).end();
    if (req.method === "HEAD")
        return res.end();
    if (root === VENCORD_PATH) {
        const compressed = await vencordCompression.get(source, sourceStat, encodings[0]);
        if (compressed)
            return res.send(compressed);
    }
    await (0, promises_1.pipeline)(node_fs_1.default.createReadStream(source), compressor(encodings[0]), res).catch(() => res.destroy());
};
const joinReasonEnv = () => {
    const { joinReason, requireApproval } = util_2.Config.get().register;
    return joinReason.required || requireApproval
        ? { required: joinReason.required, minLength: joinReason.required ? joinReason.minLength : 0, maxLength: joinReason.maxLength, approval: requireApproval }
        : null;
};
function TestClientAssets(app) {
    const noCache = { setHeaders: (res) => res.set("Cache-Control", "no-cache") };
    app.get(["/assets/favicon.ico", "/favicon.ico", "/assets/favicon.svg", "/favicon.svg"], (req, res) => void (0, util_2.sendBrandImage)(res, (0, util_2.instanceIcon)() ?? { file: util_2.DEFAULT_FAVICON_FILE }, "no-cache"));
    app.get(["/manifest.webmanifest", "/manifest.json"], (req, res) => {
        res.set("Cache-Control", "no-cache");
        res.type("application/manifest+json").send(JSON.stringify((0, util_2.appManifest)()));
    });
    app.get("/assets/pwa/:file", async (req, res) => {
        const size = Number(/^icon-(180|192|512)\.png$/.exec(req.params.file)?.[1]);
        if (!size)
            return res.sendStatus(404);
        const png = await (0, util_2.appIconPng)(size);
        if (!png)
            return (0, util_2.sendBrandImage)(res, (0, util_2.instanceIcon)() ?? { file: util_2.DEFAULT_ICON_FILE }, "no-cache");
        res.set("Cache-Control", "public, max-age=21600").type("png").send(png);
    });
    app.get("/assets/:file", async (req, res, next) => {
        const branded = BrandMarkup_1.BRANDED_CLIENT_ASSETS[req.params.file];
        if (!branded)
            return next();
        res.set("Cache-Control", "no-cache");
        const logo = branded.wordmark && (0, util_2.brandImageUrls)().logo;
        if (logo)
            return res.redirect(302, logo);
        res.type("image/svg+xml").send(branded.svg((0, util_2.instanceName)(), await (0, util_2.instanceIconDataUri)()));
    });
    app.get("/e2ee-sw.js", (req, res) => {
        res.set({ "Cache-Control": "no-cache", "Service-Worker-Allowed": "/" });
        return res.type("js").sendFile(node_path_1.default.join(ASSET_FOLDER_PATH, "public", "e2ee", "sw.js"), {
            cacheControl: false,
            dotfiles: "allow",
        });
    });
    app.get("/mobile/meowcord.js", MobileBundle_1.sendMobileBundle);
    app.get("/notifications-sw.js", (req, res) => {
        res.set("Cache-Control", "no-cache");
        return res.type("js").sendFile(node_path_1.default.join(ASSET_FOLDER_PATH, "public", "notifications", "sw.js"), {
            cacheControl: false,
            dotfiles: "allow",
        });
    });
    app.get("/e2ee/attachments/{*splat}", (req, res) => res.status(404).type("txt").send("This content is no longer available."));
    app.use("/assets", (0, CompressedStatic_1.compressedStatic)(node_path_1.default.join(ASSET_FOLDER_PATH, "public")), express_1.default.static(node_path_1.default.join(ASSET_FOLDER_PATH, "public")));
    app.get("/assets/vencord/:file", (req, res, next) => void serveAsset(req, res, next, VENCORD_PATH, false).catch(next));
    app.use("/assets/vencord", express_1.default.static(VENCORD_PATH, noCache));
    app.use("/vendor/monaco", express_1.default.static(node_path_1.default.join(VENCORD_PATH, "vendor", "monaco"), noCache));
    const manifestPath = node_path_1.default.join(CACHE_PATH, "release-manifest.json");
    const reviewedAssets = new Set(node_fs_1.default.existsSync(manifestPath) ? JSON.parse(node_fs_1.default.readFileSync(manifestPath, "utf8")).assets : []);
    app.get("/assets/:file", (req, res, next) => {
        if (/\.(?:js|css|wasm)$/.test(req.params.file) && !reviewedAssets.has(req.params.file))
            return res.sendStatus(404);
        return void serveAsset(req, res, next, CACHE_PATH, true).catch(next);
    });
}
const buildHtml = () => {
    const source = node_fs_1.default.readFileSync(node_path_1.default.join(CACHE_PATH, "index.html"), "utf8");
    const { client } = util_2.Config.get();
    const envMatch = source.match(ClientHtml_1.GLOBAL_ENV_SCRIPT);
    if (!envMatch)
        throw new Error("[TestClient] assets/cache/index.html has no GLOBAL_ENV, rerun `bun run generate:client`");
    const sandbox = { window: {} };
    node_vm_1.default.runInNewContext(`window.GLOBAL_ENV =${envMatch[1]}`, sandbox);
    const images = (0, util_2.brandImageUrls)();
    const env = (0, ClientHtml_1.clientEnvScript)((0, ClientHtml_1.baseGlobalEnv)(sandbox.window.GLOBAL_ENV ?? {}), {
        instanceName: client.instanceName,
        instanceId: (0, federation_1.instanceId)(),
        activityApplicationHost: client.activityApplicationHost,
        loadingTips: client.loadingTips,
        loadingSvg: client.loadingSvg,
        icon: images.icon,
        logo: images.logo,
        helpUrl: (0, util_2.helpUrl)(),
        allowSlowmodeBypass: util_2.Config.get().limits.channel.allowSlowmodeBypass === true,
        e2eeTrustServer: util_2.Config.get().limits.e2ee.trustServerByDefault !== false,
        maxGroupDmRecipients: util_2.Config.get().limits.channel.maxGroupDmRecipients,
        emailRequired: util_2.Config.get().register.email.required === true,
        joinReason: joinReasonEnv(),
    });
    const patches = node_fs_1.default.existsSync(PATCH_PATH)
        ? node_fs_1.default
            .readdirSync(PATCH_PATH)
            .filter((x) => x.endsWith(".js"))
            .sort()
            .map((x) => `<script>${node_fs_1.default.readFileSync(node_path_1.default.join(PATCH_PATH, x), "utf8")}</script>`)
            .join("\n")
        : "";
    const vencord = (0, ClientHtml_1.vencordScriptTag)(node_fs_1.default.existsSync(VENCORD_SCRIPT) ? (0, node_crypto_1.createHash)("sha256").update(node_fs_1.default.readFileSync(VENCORD_SCRIPT)).digest("hex").slice(0, 12) : null);
    const title = (0, ClientHtml_1.escapeTitle)(client.instanceName);
    if (!vencord)
        console.warn("[TestClient] assets/vencord/vencord.js is missing, run `bun run build:vencord` to build the client mods");
    return (0, ClientHtml_1.finishClientHtml)((0, ClientHtml_1.prepareClientHtml)(source), `${env}\n${vencord}\n${patches}`, title, (0, ClientHtml_1.appMetaTags)(title, (0, util_2.appIconUrl)(180)));
};
const clientRoots = () => {
    const html = node_fs_1.default.readFileSync(node_path_1.default.join(CACHE_PATH, "index.html"), "utf8");
    const entry = html.match(/src="\/assets\/(web\.[0-9a-f]+\.js)"/)?.[1];
    if (!entry)
        return null;
    return (0, ClientHtml_1.clientRootsFromEntry)(node_fs_1.default.readFileSync(node_path_1.default.join(CACHE_PATH, entry), "utf8"));
};
const FRIEND_NAME = /^[\p{L}\p{N}_.-]{1,32}$/u;
const renderAddFriend = (origin, name) => {
    const handle = `${name}@${(0, federation_1.instanceId)() ?? new URL(origin).host}`;
    const preview = (0, util_2.openGraphTags)(origin, {
        title: `Add ${name} on ${(0, util_2.instanceName)()}`,
        description: `Add ${handle} as a friend from any Meowcord instance.`,
        url: `/add/${encodeURIComponent(name)}`,
    });
    return (0, util_2.brandPage)(node_fs_1.default.readFileSync(node_path_1.default.join(ASSET_FOLDER_PATH, "public", "add-friend.html"), "utf8"))
        .replace("__OPEN_GRAPH__", preview)
        .replaceAll("__FRIEND_NAME__", (0, util_2.escapeHtml)(name))
        .replaceAll("__FRIEND_HANDLE__", (0, util_2.escapeHtml)(handle))
        .replaceAll("__OPEN_HREF__", (0, util_2.escapeHtml)(`/channels/@me?add=${encodeURIComponent(name)}`));
};
const renderNotFound = () => (0, util_2.brandPage)(node_fs_1.default.readFileSync(node_path_1.default.join(ASSET_FOLDER_PATH, "public", "not-found.html"), "utf8"));
const renderPage = () => {
    const html = buildHtml();
    const body = Buffer.from(html);
    return {
        html,
        body,
        etag: `"${(0, node_crypto_1.createHash)("sha1").update(body).digest("base64url")}"`,
        br: node_zlib_1.default.brotliCompressSync(body, {
            params: {
                [node_zlib_1.default.constants.BROTLI_PARAM_QUALITY]: 11,
                [node_zlib_1.default.constants.BROTLI_PARAM_MODE]: node_zlib_1.default.constants.BROTLI_MODE_TEXT,
            },
        }),
        gzip: node_zlib_1.default.gzipSync(body, { level: 9 }),
    };
};
function TestClient(app) {
    if (!util_2.Config.get().client.useTestClient || !node_fs_1.default.existsSync(node_path_1.default.join(CACHE_PATH, "index.html")))
        return;
    require(node_path_1.default.resolve(__dirname, "../../scripts/client-release.js")).check(CACHE_PATH);
    const brandStamp = () => JSON.stringify([
        util_2.Config.get().client,
        (0, util_2.brandImageUrls)(),
        (0, util_2.helpUrl)(),
        util_2.Config.get().limits.channel.maxGroupDmRecipients,
        util_2.Config.get().limits.channel.allowSlowmodeBypass,
        util_2.Config.get().limits.e2ee.trustServerByDefault,
        util_2.Config.get().register.email.required,
        util_2.Config.get().register.joinReason,
        util_2.Config.get().register.requireApproval,
    ]);
    let brand = brandStamp();
    let page = renderPage();
    let roots = clientRoots();
    const missLog = node_path_1.default.join(ASSET_FOLDER_PATH, "cacheMisses");
    app.get("/assets/version.:channel.json", (req, res) => {
        const hash = node_fs_1.default.readFileSync(node_path_1.default.join(CACHE_PATH, "index.html"), "utf8").match(/"VERSION_HASH":"(\w+)"/)?.[1];
        res.set("Cache-Control", "no-cache").json({ hash, required: false });
    });
    app.get("/assets/:file", async (req, res) => {
        const file = req.params.file;
        if (!/^[\w.-]+$/.test(file) || /\.(?:map|js|css|wasm)$/.test(file))
            return res.sendStatus(404);
        if (!util_2.Config.get().externalRequests.discordClientAssets)
            return res.sendStatus(404);
        const upstream = await fetch(`${UPSTREAM}/assets/${file}`, {
            signal: AbortSignal.timeout(15000),
            redirect: "error",
        }).catch(() => null);
        if (!upstream?.ok)
            return res.sendStatus(upstream?.status ?? 502);
        const contentType = upstream.headers.get("content-type");
        if (contentType)
            res.type(contentType);
        node_fs_1.default.promises.appendFile(missLog, `${file}\n`).catch(() => { });
        const body = Buffer.from(await upstream.arrayBuffer());
        await node_fs_1.default.promises.writeFile(node_path_1.default.join(CACHE_PATH, file), body).catch(() => { });
        res.send(body);
    });
    const sourceStamp = () => [node_path_1.default.join(CACHE_PATH, "index.html"), PATCH_PATH, VENCORD_SCRIPT, ...(node_fs_1.default.existsSync(PATCH_PATH) ? node_fs_1.default.readdirSync(PATCH_PATH).map((x) => node_path_1.default.join(PATCH_PATH, x)) : [])]
        .map((x) => node_fs_1.default.statSync(x, { throwIfNoEntry: false })?.mtimeMs ?? 0)
        .join();
    let stamp = DEVELOPMENT ? sourceStamp() : "";
    app.get("/add/:name", async (req, res, next) => {
        const name = String(req.params.name);
        if (!FRIEND_NAME.test(name))
            return next();
        const user = await database_1.User.findOne({ where: { username: name, federated_instance: (0, typeorm_1.IsNull)(), bot: false, deleted: false }, select: { id: true, username: true } }).catch(() => null);
        if (!user)
            return next();
        res.set("Cache-Control", "no-cache")
            .type("html")
            .send(renderAddFriend((0, util_2.requestOrigin)(req), name));
    });
    app.get("/gift/:code", (req, res) => res.redirect(`/gifts/${encodeURIComponent(req.params.code)}`));
    app.get("/{*splat}", (req, res, next) => {
        if (/^\/(api|cdn|attachments|avatars|icons|banners|emojis|stickers|imageproxy)\b/.test(req.path))
            return next();
        const sourceChanged = DEVELOPMENT && stamp !== (stamp = sourceStamp());
        if (sourceChanged)
            roots = clientRoots();
        if (sourceChanged || brand !== (brand = brandStamp()))
            page = renderPage();
        if (roots && !roots.has(req.path.split("/")[1].toLowerCase()))
            return res.status(404).set("Cache-Control", "no-cache").type("html").send(renderNotFound());
        const inviteCode = (0, util_1.inviteCodeFromPath)(req.path);
        if (inviteCode)
            return void (0, util_1.invitePage)(inviteCode)
                .then((preview) => {
                const body = Buffer.from(page.html.replace("</head>", `    ${(0, util_2.openGraphTags)((0, util_2.requestOrigin)(req), preview ?? (0, util_2.instancePage)())}\n</head>`));
                res.set("Cache-Control", "no-cache").type("html");
                res.vary("Accept-Encoding");
                if (!acceptedEncodings(req.headers["accept-encoding"]).includes("gzip"))
                    return res.send(body);
                res.set("Content-Encoding", "gzip").send(node_zlib_1.default.gzipSync(body));
            })
                .catch(next);
        res.set({ "Cache-Control": "no-cache", ETag: page.etag });
        res.vary("Accept-Encoding");
        res.type("html");
        if (req.fresh)
            return res.status(304).end();
        const encoding = acceptedEncodings(req.headers["accept-encoding"]).find((x) => x === "br" || x === "gzip");
        if (encoding)
            res.set("Content-Encoding", encoding);
        res.send(encoding ? page[encoding] : page.body);
    });
}
//# sourceMappingURL=TestClient.js.map