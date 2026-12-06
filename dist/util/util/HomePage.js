"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.homePage = exports.escapeHtml = void 0;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const Config_1 = require("./Config");
const Constants_1 = require("./Constants");
const Branding_1 = require("./Branding");
const OpenGraph_1 = require("./OpenGraph");
const escapeHtml = (text) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
exports.escapeHtml = escapeHtml;
const homePage = (origin) => {
    const { general, register } = Config_1.Config.get();
    const name = (0, exports.escapeHtml)((0, Branding_1.instanceName)());
    const closed = register.disabled || !register.allowNewRegistration;
    const inviteOnly = !closed && register.requireInvite;
    const email = general.correspondenceEmail?.trim();
    const contact = email ? `<a href="mailto:${(0, exports.escapeHtml)(email)}">${(0, exports.escapeHtml)(email)}</a>` : null;
    const actions = closed
        ? `<a class="button primary" href="/login">Sign in</a>`
        : `<a class="button primary" href="/register">Create an account</a><a class="button" href="/login">Sign in</a>`;
    const joinNote = closed
        ? "New accounts are closed right now. Existing accounts can still sign in."
        : inviteOnly
            ? "You need an invite link from someone already here to create an account."
            : "Signing up takes a minute and doesn't need a phone number.";
    const joinAnswer = closed
        ? `<p>${name} isn't taking new accounts right now.${contact ? ` You can ask the people who run it at ${contact}.` : ""}</p>`
        : inviteOnly
            ? `<p>Ask someone who already has an account for an invite link, then open it to create yours. Accounts created without an invite are turned away.</p>`
            : `<p>Pick <a href="/register">Create an account</a>, choose a username and password and solve a short check that proves you're human. An email address is only needed if this instance asks for one.</p>`;
    const faq = [
        [
            `What is ${name}?`,
            `<p>${name} is a chat service with servers, channels, DMs, voice and video. It runs on <a href="https://github.com/meowcorded/meowcord">Meowcord</a>, a self-hosted server that speaks the same protocol as Discord, so the app in your browser looks and works the way you'd expect.</p>`,
        ],
        ["Is this Discord?", `<p>No. ${name} is its own service with its own accounts. Your Discord account doesn't work here, and nothing you post here is sent to Discord.</p>`],
        ["How do I join?", joinAnswer],
        [
            "Does anything cost money?",
            "<p>No. Every account gets every premium feature, every server is at the highest boost level, and every item in the shop is free. There's nothing to buy and no ads.</p>",
        ],
        [
            "Who can read my messages?",
            `<p>Direct messages and group DMs are end-to-end encrypted. Your browser encrypts them before they leave your device, so the server only stores ciphertext it can't read. Messages in server channels aren't end-to-end encrypted, and the people who run ${name} can access them.</p>`,
        ],
        [
            "Is there a desktop or mobile app?",
            `<p>${name} runs in any recent desktop or mobile browser, so there's nothing to install. Bookmark this page or add it to your home screen to open it like an app.</p>`,
        ],
        [
            `Who runs ${name}?`,
            `<p>${name} is run independently by its own operators, not by the Meowcord project.${contact ? ` You can reach them at ${contact}.` : ""} Read the <a href="/terms">terms</a>, the <a href="/privacy">privacy policy</a> and the <a href="/guidelines">community guidelines</a> before you join.</p>`,
        ],
    ];
    const page = node_fs_1.default.readFileSync(node_path_1.default.join(Constants_1.PUBLIC_ASSETS_FOLDER, "index.html"), "utf8");
    return (0, Branding_1.brandPage)(page
        .replace("__OPEN_GRAPH__", origin ? (0, OpenGraph_1.openGraphTags)(origin, (0, OpenGraph_1.instancePage)()) : "")
        .replaceAll("__TAGLINE__", (0, exports.escapeHtml)((0, OpenGraph_1.instanceDescription)()))
        .replace("__ACTIONS__", actions)
        .replace("__JOIN_NOTE__", joinNote)
        .replace("__FAQ__", faq
        .map(([question, answer]) => `<details><summary><span>${question}</span><i aria-hidden="true"></i></summary><div class="answer">${answer}</div></details>`)
        .join(""))
        .replace("__CONTACT__", contact ? `<a href="mailto:${(0, exports.escapeHtml)(email)}">Contact</a>` : ""));
};
exports.homePage = homePage;
//# sourceMappingURL=HomePage.js.map