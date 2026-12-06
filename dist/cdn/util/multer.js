"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.multer = void 0;
exports.internalUpload = internalUpload;
const tslib_1 = require("tslib");
const multer_1 = tslib_1.__importDefault(require("multer"));
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const uploadAdmission_1 = require("./uploadAdmission");
exports.multer = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fields: 10,
        files: 10,
        fileSize: 1024 * 1024 * 100,
    },
});
function internalUpload(handler) {
    const upload = (0, uploadAdmission_1.bufferedUpload)(uploadAdmission_1.internalUploadBufferLimit, exports.multer.single("file"), handler, uploadAdmission_1.internalUploadBufferOverhead);
    return (req, res, next) => {
        if (!(0, util_1.isRequestSignature)(req.headers.signature))
            return next(new HTTPError_1.HTTPError("Invalid request signature", 403));
        return upload(req, res, next);
    };
}
//# sourceMappingURL=multer.js.map