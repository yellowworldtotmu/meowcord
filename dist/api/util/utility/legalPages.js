"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.legalPageRouter = void 0;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const PAGES = {
    terms: { title: "Terms of Service", url: () => util_1.Config.get().general.tosPage },
    privacy: {
        title: "Privacy Policy",
        url: () => util_1.Config.get().general.privacyPage || util_1.Config.get().general.tosPage,
    },
    guidelines: {
        title: "Community Guidelines",
        url: () => util_1.Config.get().general.guidelinesPage || util_1.Config.get().general.tosPage,
    },
};
const escapeHtml = (text) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isWebUrl = (url) => !!url && /^https?:\/\//i.test(url.trim());
const legalPageRouter = (kind) => {
    const router = (0, express_1.Router)({ mergeParams: true });
    router.get("/", (0, middlewares_1.route)({
        spacebarOnly: true,
        authentication: "never",
    }), async (req, res) => {
        const { title, url } = PAGES[kind];
        const target = url();
        res.set("Cache-Control", "no-cache");
        if (isWebUrl(target))
            return res.redirect(302, target.trim());
        const { correspondenceEmail, frontPage } = util_1.Config.get().general;
        const contact = correspondenceEmail
            ? `<p>Questions about how this instance is run can be sent to <a href="mailto:${escapeHtml(correspondenceEmail)}">${escapeHtml(correspondenceEmail)}</a>.</p>`
            : "";
        const page = await promises_1.default.readFile(node_path_1.default.join(util_1.PUBLIC_ASSETS_FOLDER, "legal.html"), "utf8");
        res.type("html").send(page
            .replaceAll("__INSTANCE_NAME__", escapeHtml((0, util_1.instanceName)()))
            .replaceAll("__TITLE__", escapeHtml(title))
            .replaceAll("__HOME__", escapeHtml(isWebUrl(frontPage) ? frontPage.trim() : "/"))
            .replace("__CONTACT__", contact));
    });
    return router;
};
exports.legalPageRouter = legalPageRouter;
//# sourceMappingURL=legalPages.js.map