"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FieldError = void 0;
exports.makeObjectErrorContent = makeObjectErrorContent;
exports.FieldErrors = FieldErrors;
function makeObjectErrorContent(code, message) {
    return { _errors: [{ code, message }] };
}
function FieldErrors(fields, errors) {
    const errorObj = {};
    for (const [key, { message, code }] of Object.entries(fields)) {
        errorObj[key] = {
            _errors: [
                {
                    message,
                    code: code || "BASE_TYPE_INVALID",
                },
            ],
        };
    }
    return new FieldError(50035, "Invalid Form Body", errorObj, errors);
}
// TODO: implement Image data type: Data URI scheme that supports JPG, GIF, and PNG formats. An example Data URI format is: data:image/jpeg;base64,BASE64_ENCODED_JPEG_IMAGE_DATA
// Ensure you use the proper content type (image/jpeg, image/png, image/gif) that matches the image data being provided.
class FieldError extends Error {
    code;
    message;
    errors;
    _ajvErrors;
    constructor(code, message, errors, _ajvErrors) {
        super(message);
        this.code = code;
        this.message = message;
        this.errors = errors;
        this._ajvErrors = _ajvErrors;
    }
}
exports.FieldError = FieldError;
//# sourceMappingURL=FieldError.js.map