"use strict";
/* eslint-disable @typescript-eslint/no-explicit-any */
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = require("node:fs/promises");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const Storage_1 = require("@spacebar/cdn/util/Storage");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const BrandAssetRequest_1 = require("@spacebar/util/util/BrandAssetRequest");
const router = (0, express_1.Router)({ mergeParams: true });
const STYLES = ["shield", "banner1", "banner2", "banner3", "banner4"];
const BLURPLE = 0x5865f2ff;
const DARK = 0x2b2d31ff;
const GREY = 0x555555ff;
let jimp;
const fonts = {};
const attributes = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}\\s([^>]*?)/?>`, "g"))].map(([, body]) => Object.fromEntries([...body.matchAll(/(\w+)="([^"]*)"/g)].map(([, key, value]) => [key, /^-?\d+$/.test(value) ? Number(value) : value])));
const font = (name) => {
    fonts[name] ??= (async () => {
        const file = require("jimp/fonts")[name];
        const xml = await (0, promises_1.readFile)(file, "utf8");
        const pages = [];
        for (const page of attributes(xml, "page"))
            pages[page.id] = await jimp.Jimp.read(await (0, promises_1.readFile)(node_path_1.default.join(node_path_1.default.dirname(file), page.file)));
        const kernings = {};
        for (const { first, second, amount } of attributes(xml, "kerning"))
            (kernings[String.fromCharCode(first)] ??= {})[String.fromCharCode(second)] = amount;
        return {
            info: attributes(xml, "info")[0],
            common: attributes(xml, "common")[0],
            pages,
            chars: Object.fromEntries(attributes(xml, "char").map((char) => [String.fromCharCode(char.id), char])),
            kernings,
        };
    })().catch((error) => {
        delete fonts[name];
        throw error;
    });
    return fonts[name];
};
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    if (!guild.widget_enabled)
        throw util_1.DiscordApiErrors.EMBED_DISABLED;
    const style = req.query.style?.toString() || "shield";
    if (!STYLES.includes(style))
        throw new HTTPError_1.HTTPError("Value must be one of ('shield', 'banner1', 'banner2', 'banner3', 'banner4').", 400);
    try {
        jimp ??= require("jimp");
    }
    catch {
        throw new HTTPError_1.HTTPError("Widget images are not available on this instance.", 501);
    }
    const { Jimp, measureText } = jimp;
    const online = await database_1.Guild.countPresences(guild_id);
    const presence = `${online} Online`;
    const [small, medium, large] = await Promise.all([font("SANS_8_WHITE"), font("SANS_16_WHITE"), font("SANS_32_WHITE")]).catch(() => {
        throw new HTTPError_1.HTTPError("Widget images are not available on this instance.", 501);
    });
    const fit = (text, f, width) => {
        if (measureText(f, text) <= width)
            return text;
        let cut = text;
        while (cut.length > 1 && measureText(f, `${cut}...`) > width)
            cut = cut.slice(0, -1);
        return `${cut}...`;
    };
    const iconImage = async (size) => {
        const file = guild.icon ? await Storage_1.storage.get(`icons/${guild_id}/${guild.icon}`).catch(() => null) : null;
        const image = file && (0, BrandAssetRequest_1.withinBrandImageLimits)(file, { maxSide: 4096, maxPixels: 4096 * 4096 }) ? await Jimp.read(file).catch(() => null) : null;
        const icon = image ? image.cover({ w: size, h: size }) : new Jimp({ width: size, height: size, color: 0x4e5058ff });
        return icon.circle();
    };
    if (style === "shield") {
        const label = "Discord";
        const left = measureText(small, label) + 12;
        const right = measureText(small, presence) + 12;
        const image = new Jimp({ width: left + right, height: 20, color: GREY });
        image.composite(new Jimp({ width: right, height: 20, color: BLURPLE }), left, 0);
        image.print({ font: small, x: 6, y: 5, text: label });
        image.print({ font: small, x: left + 6, y: 5, text: presence });
        res.set("Content-Type", "image/png");
        res.set("Cache-Control", "public, max-age=300");
        return res.send(await image.getBuffer("image/png"));
    }
    const layouts = {
        banner1: { width: 320, height: 82, icon: 50, x: 16, y: 16, join: true },
        banner2: { width: 320, height: 76, icon: 36, x: 14, y: 20, join: true },
        banner3: { width: 320, height: 68, icon: 50, x: 9, y: 9 },
        banner4: { width: 320, height: 194, icon: 50, x: 16, y: 130, hero: 116 },
    };
    const layout = layouts[style];
    const image = new Jimp({
        width: layout.width,
        height: layout.height,
        color: layout.hero ? DARK : BLURPLE,
    });
    if (layout.hero) {
        image.composite(new Jimp({ width: layout.width, height: layout.hero, color: BLURPLE }), 0, 0);
        image.print({
            font: large,
            x: 16,
            y: layout.hero / 2 - 18,
            text: fit("Join my server", large, layout.width - 32),
        });
    }
    const joinWidth = layout.join ? 64 : 0;
    if (layout.join) {
        const button = new Jimp({ width: joinWidth - 12, height: 28, color: 0xffffff33 });
        image.composite(button, layout.width - joinWidth, Math.round(layout.height / 2 - 14));
        image.print({
            font: small,
            x: layout.width - joinWidth + 15,
            y: Math.round(layout.height / 2 - 6),
            text: "Join",
        });
    }
    image.composite(await iconImage(layout.icon), layout.x, layout.y);
    const textX = layout.x + layout.icon + 12;
    const textWidth = layout.width - textX - joinWidth - 12;
    const textY = layout.y + Math.round(layout.icon / 2) - 16;
    image.print({ font: medium, x: textX, y: textY, text: fit(guild.name, medium, textWidth) });
    image.print({ font: small, x: textX, y: textY + 20, text: fit(presence, small, textWidth) });
    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "public, max-age=300");
    return res.send(await image.getBuffer("image/png"));
});
exports.default = router;
//# sourceMappingURL=widget.png.js.map