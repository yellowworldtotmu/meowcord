"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setCacheControl = setCacheControl;
exports.setCacheControlNotFound = setCacheControlNotFound;
exports.validateServerAuth = validateServerAuth;
const util_1 = require("@spacebar/util");
const lambert_server_1 = require("lambert-server");
function setCacheControl(req, res, next) {
    const cacheDuration = 21600; // 6 hours
    res.setHeader("Cache-Control", `public, max-age=${cacheDuration}, s-maxage=${cacheDuration}, immutable`);
    next();
}
function setCacheControlNotFound(req, res) {
    const cacheDuration = 60; // 1 minute
    res.setHeader("Cache-Control", `public, max-age=${cacheDuration}, s-maxage=${cacheDuration}, immutable`);
    res.status(404).send(`${req.path.slice(0, 256)} not found`);
}
function validateServerAuth(req, res, next) {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new lambert_server_1.HTTPError("Invalid request signature");
    next();
}
//# sourceMappingURL=middlewares.js.map