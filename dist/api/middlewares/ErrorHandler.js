"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redactBody = redactBody;
exports.ErrorHandler = ErrorHandler;
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const extensions_1 = require("@spacebar/extensions");
const EntityNotFoundErrorRegex = /"(\w+)"/;
const SECRET_BODY_KEY = /pass|token|secret|code|ticket|key|credential|nonce|otp|hash|authorization|private|e2ee|ciphertext|content|email|phone|login/i;
function redactBody(body, depth = 0) {
    if (Array.isArray(body))
        return depth > 4 ? "[array]" : body.map((value) => redactBody(value, depth + 1));
    if (!body || typeof body !== "object" || Buffer.isBuffer(body))
        return Buffer.isBuffer(body) ? `[${body.length} bytes]` : body;
    if (depth > 4)
        return "[object]";
    return Object.fromEntries(Object.entries(body).map(([key, value]) => [key, SECRET_BODY_KEY.test(key) ? "[redacted]" : redactBody(value, depth + 1)]));
}
const UNKNOWN_ENTITY_ERRORS = {
    Channel: util_1.DiscordApiErrors.UNKNOWN_CHANNEL,
    Message: util_1.DiscordApiErrors.UNKNOWN_MESSAGE,
    Guild: util_1.DiscordApiErrors.UNKNOWN_GUILD,
    Member: util_1.DiscordApiErrors.UNKNOWN_MEMBER,
    Role: util_1.DiscordApiErrors.UNKNOWN_ROLE,
    User: util_1.DiscordApiErrors.UNKNOWN_USER,
    Webhook: util_1.DiscordApiErrors.UNKNOWN_WEBHOOK,
    Emoji: util_1.DiscordApiErrors.UNKNOWN_EMOJI,
    Sticker: util_1.DiscordApiErrors.UNKNOWN_STICKER,
    Invite: util_1.DiscordApiErrors.UNKNOWN_INVITE,
    StageInstance: util_1.DiscordApiErrors.UNKNOWN_STAGE_INSTANCE,
    GuildScheduledEvent: util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT,
};
function ErrorHandler(error, req, res, next) {
    if (!error)
        return next();
    const response = error;
    if (response.name === "ResponseError" && response.status && response.body)
        return res.status(response.status).json(response.body);
    // Convert custom generic exception classes to spacebar errors
    if (error instanceof extensions_1.StringLengthOutOfBoundsException)
        error = (0, util_1.FieldErrors)({
            [error.key]: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: req.t("common:field.BASE_TYPE_BAD_LENGTH", {
                    length: `${error.min} - ${error.max}`,
                }),
            },
        });
    try {
        let code = 400;
        let httpcode = code;
        let message = error?.toString();
        let errors;
        let _ajvErrors;
        if (process.env.LOG_API_ERRORS === "true")
            console.error("[ErrorHandler] Uncaught exception:", error);
        if (error instanceof HTTPError_1.HTTPError && error.code) {
            code = httpcode = error.code;
            message = error.message;
        }
        else if (error instanceof util_1.ApiError) {
            code = error.code;
            message = error.message;
            httpcode = error.httpStatus;
        }
        else if (error.name === "EntityNotFoundError") {
            const entity = error.message.match(EntityNotFoundErrorRegex)?.[1] || "Item";
            const known = UNKNOWN_ENTITY_ERRORS[entity];
            message = known?.message ?? `${entity} could not be found`;
            code = known?.code ?? 404;
            httpcode = 404;
        }
        else if (error instanceof util_1.FederationRequestError) {
            code = 0;
            httpcode = error.status === 401 ? 502 : error.status;
            message = error.message;
        }
        else if (error instanceof util_1.FieldError) {
            code = Number(error.code);
            message = error.message;
            errors = error.errors;
            _ajvErrors = error._ajvErrors;
        }
        else if (error.name === "QueryFailedError" && /invalid input syntax for type bigint/.test(error.message)) {
            code = 0;
            httpcode = 404;
            message = "404: Not Found";
        }
        else if (error instanceof URIError) {
            code = 0;
            httpcode = 400;
            message = "The request URL contains a malformed escape sequence.";
        }
        else if (error?.type == "entity.parse.failed") {
            // body-parser failed
            httpcode = 400;
            code = 50109;
            message = "The request body contains invalid JSON.";
        }
        else {
            console.error(`[Error] ${code} ${req.url}\n`, errors ?? error, "\nbody:", redactBody(req.body));
            message = "500: Internal Server Error";
            code = 0;
            httpcode = 500;
        }
        if (httpcode > 511)
            httpcode = 400;
        const retry_after = error.retry_after;
        if (retry_after !== undefined) {
            res.setHeader("Retry-After", Math.ceil(retry_after));
            return res.status(httpcode).json({ code, message, retry_after, global: false });
        }
        res.status(httpcode).json({ code, message, errors, _ajvErrors, request: `${req.method} ${req.url}` });
    }
    catch (error) {
        console.error(`[Internal Server Error] 500`, error);
        return res.status(500).json({ code: 0, message: "500: Internal Server Error" });
    }
}
//# sourceMappingURL=ErrorHandler.js.map