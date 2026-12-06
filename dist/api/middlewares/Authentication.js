"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Authentication = Authentication;
exports.handleAuthentication = handleAuthentication;
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const storageOwnership_1 = require("../../cdn/util/storageOwnership");
const CORS_1 = require("./CORS");
async function Authentication(req, res, next) {
    if (req.method === "OPTIONS")
        return (0, CORS_1.CORS)(req, res, next);
    if (req.isAuthenticated !== undefined)
        return next();
    if (req.headers.cookie?.split("; ").find((x) => x.startsWith("__sb_sessid=")))
        req.fingerprint = req.headers.cookie
            .split("; ")
            .find((x) => x.startsWith("__sb_sessid="))
            .split("=")[1];
    else
        res.setHeader("Set-Cookie", `__sb_sessid=${(req.fingerprint = extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 32))}; Secure; HttpOnly; SameSite=None; Path=/`);
    await handleAuthentication(req);
    return req.isAuthenticated && req.user_id ? storageOwnership_1.storageOwnership.run(`user:${req.user_id}`, () => next()) : next();
}
async function handleAuthentication(req) {
    if (!req.headers.authorization || /^Basic\s/i.test(req.headers.authorization)) {
        req.isAuthenticated = false;
        return;
    }
    try {
        const relayHeader = req.headers["x-meowcord-relay"];
        req.federationRelay =
            typeof relayHeader === "string" && relayHeader === (0, util_1.federationRelaySecret)() && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");
        const foreignOrigin = !!req.headers.origin && !(0, CORS_1.isInstanceOrigin)(req, req.headers.origin);
        const sentFingerprint = !!req.fingerprint && !!req.headers.cookie?.split("; ").includes(`__sb_sessid=${req.fingerprint}`);
        const options = {
            ipAddress: req.ip,
            fingerprint: foreignOrigin || !sentFingerprint ? undefined : req.fingerprint,
            federationRelay: req.federationRelay,
            propagateBans: !foreignOrigin,
        };
        const { decoded, user, session, oauth2 } = (req.tokenData = (0, util_1.isOAuth2AccessToken)(req.headers.authorization)
            ? await (0, util_1.checkOAuth2Token)(req.headers.authorization, options)
            : await (0, util_1.checkToken)(req.headers.authorization, options));
        if (user.federated_instance) {
            const path = (0, util_1.relayApiPath)(req.originalUrl.split("?")[0]);
            if (!req.federationRelay || !path || !(0, util_1.relayLoopbackAllowed)(req.method, path))
                throw new Error("A shadow user's relay token can't reach this route");
        }
        req.token = decoded;
        req.user_id = decoded.id;
        req.user_bot = user.bot;
        req.user = user;
        req.session = session;
        req.oauth2 = oauth2;
        req.rights = await (0, util_1.effectiveRights)(user.id, user.rights);
        req.isAuthenticated = true;
        const superProperties = req.headers["x-super-properties"];
        if (session && !session.client_info?.os && typeof superProperties === "string") {
            const properties = (() => {
                try {
                    return JSON.parse(Buffer.from(superProperties, "base64").toString("utf8"));
                }
                catch {
                    return null;
                }
            })();
            if (typeof properties?.os === "string" && properties.os) {
                const browser = typeof properties.browser === "string" ? properties.browser : undefined;
                session.client_info = {
                    ...session.client_info,
                    os: properties.os,
                    browser,
                    platform: (0, util_1.getClientPlatform)({ os: properties.os, browser }),
                };
                await database_1.Session.update({ session_id: session.session_id }, { client_info: session.client_info });
            }
        }
    }
    catch (e) {
        req.isAuthenticated = false;
        console.error("[Authentication] Token was provided, but was invalid:", e);
    }
}
//# sourceMappingURL=Authentication.js.map