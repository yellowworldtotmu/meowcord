"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/util");
const federationMedia_1 = require("@spacebar/api/util/utility/federationMedia");
const federationMedia_2 = require("../util/federationMedia");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/{*path}", async (req, res) => {
    const path = req.originalUrl.split("?")[0];
    const start = path.indexOf(`${util_1.FEDERATION_UPLOAD_PREFIX}/`);
    const match = start === -1 ? null : /^\/([^/]{1,260})\/([^/]{1,64})(\/.*)$/.exec(path.slice(start + util_1.FEDERATION_UPLOAD_PREFIX.length));
    if (!match || !(0, util_1.isFederatedUploadPath)(match[3]))
        return res.status(404).type("text/plain").send("Not a federated upload path");
    const instanceId = match[1].toLowerCase();
    const remotePath = `${match[3]}${(0, federationMedia_2.requestSearch)(req)}`;
    if (!(0, federationMedia_1.verifyUploadPath)(instanceId, match[2], remotePath))
        return res.status(403).type("text/plain").send("Invalid or expired upload URL");
    const instance = await (0, federationMedia_1.federatedInstance)(instanceId);
    if (!instance)
        return res.status(403).type("text/plain").send("This instance does not federate with that instance");
    const length = req.headers["content-length"];
    const parsedBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body === undefined ? "" : JSON.stringify(req.body));
    try {
        const result = await (0, federationMedia_1.forwardUpload)(instance.id, `${instance.url}${remotePath}`, req.readableEnded ? [parsedBody] : req, {
            contentType: req.headers["content-type"],
            contentLength: req.readableEnded || length === undefined ? undefined : Number(length),
        });
        res.status(result.status);
        if (result.contentType)
            res.setHeader("Content-Type", result.contentType);
        return res.end(result.body);
    }
    catch (error) {
        return (0, federationMedia_2.sendFederationError)(res, error);
    }
});
exports.default = router;
//# sourceMappingURL=federation-upload.js.map