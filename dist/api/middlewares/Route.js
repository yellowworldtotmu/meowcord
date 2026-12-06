"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripNull = stripNull;
exports.followNullPath = followNullPath;
exports.bigNumberToString = bigNumberToString;
exports.route = route;
const util_1 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const staffAudit_1 = require("../util/utility/staffAudit");
const fieldCaps_1 = require("../util/utility/fieldCaps");
const schemas_1 = require("@spacebar/schemas");
const bignumber_js_1 = require("bignumber.js");
const ignoredRequestSchemas = [
    // skip validation for settings proto JSON updates - TODO: figure out if this even possible to fix?
    "SettingsProtoUpdateJsonSchema",
];
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
function stripNull(obj) {
    for (const [key, value] of Object.entries(obj)) {
        if (value instanceof Object || (value && !value.__proto__)) {
            stripNull(value);
        }
        else if (value === null) {
            //@ts-expect-error this is fine
            delete obj[key];
        }
    }
}
// eslint-disable-next-line
function followNullPath(obj1, nullObj) {
    for (const [key, value] of Object.entries(nullObj)) {
        if (key in obj1)
            if (value instanceof Object) {
                if (obj1[key] instanceof Object)
                    //@ts-expect-error this works lol
                    followNullPath(obj1[key], nullObj[key]);
                else
                    delete obj1[key];
            }
            else if (obj1[key] instanceof Object) {
                stripNull(obj1[key]);
            }
    }
}
//It's pretty safe to assume numbers over the number limit aren't really meant to be numbers, so we turn them to strings.
function bigNumberToString(obj1) {
    if (obj1 && typeof obj1 === "object") {
        for (const [key, value] of Object.entries(obj1)) {
            if (typeof value === "object") {
                if (value instanceof bignumber_js_1.BigNumber) {
                    //@ts-expect-error this is fine lol
                    obj1[key] = value.toString();
                }
                bigNumberToString(value);
            }
        }
    }
}
function route(opts) {
    let validate;
    if (opts.requestBody) {
        try {
            validate = (0, schemas_1.getAjv)().getSchema(opts.requestBody);
        }
        catch (e) {
            console.error("AJV getSchema failed!");
            throw e;
        }
        if (!validate)
            throw new Error(`Body schema ${opts.requestBody} not found`);
    }
    opts.authentication ??= "required";
    return async (req, res, next) => {
        const applicationParam = req.params.application_id;
        if (req.oauth2 && applicationParam !== undefined && applicationParam !== req.oauth2.application_id)
            throw new util_1.ApiError("401: Unauthorized", 0, 401);
        if (req.oauth2 && !(opts.oauth2 && (!opts.oauth2.length || opts.oauth2.some((scope) => req.oauth2.scopes.includes(scope))))) {
            if (opts.authentication === "required")
                throw new util_1.ApiError("401: Unauthorized", 0, 401);
            Object.assign(req, {
                isAuthenticated: false,
                user_id: undefined,
                user: undefined,
                oauth2: undefined,
            });
        }
        if (opts.authentication === "required" && !req.isAuthenticated)
            throw new util_1.ApiError("401: Unauthorized", 0, 401);
        if (opts.authentication === "required" &&
            !opts.allowUnverified &&
            !READ_METHODS.has(req.method) &&
            req.user?.verified === false &&
            !req.user.bot &&
            util_1.Config.get().login.requireVerification)
            throw util_1.DiscordApiErrors.ACCOUNT_VERIFICATION_REQUIRED;
        const malformed = ["channel_id", "message_id"].find((key) => {
            const value = req.params[key];
            return value !== undefined && value !== "@original" && !/^\d{1,20}$/.test(value);
        });
        if (malformed)
            throw (0, util_1.FieldErrors)({
                [malformed]: {
                    code: "NUMBER_TYPE_COERCE",
                    message: `Value "${req.params[malformed]}" is not snowflake.`,
                },
            });
        if (!READ_METHODS.has(req.method))
            (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]);
        if (opts.permission) {
            const { guild_id, channel_id } = req.params;
            const user = req.user?.id === req.user_id ? req.user : undefined;
            if (opts.channelRelations && channel_id) {
                req.channel = await database_1.Channel.findOneOrFail({
                    where: { id: channel_id },
                    relations: opts.channelRelations,
                });
                req.permission = await (0, util_1.getPermission)(req.user_id, req.channel.guild_id || guild_id, req.channel, { user });
            }
            else
                req.permission = await (0, util_1.getPermission)(req.user_id, guild_id, channel_id, { user });
            const requiredPerms = Array.isArray(opts.permission) ? opts.permission : [opts.permission];
            if (channel_id && !req.permission.has("VIEW_CHANNEL"))
                throw util_1.DiscordApiErrors.MISSING_ACCESS;
            requiredPerms.forEach((perm) => {
                // bitfield comparison: check if user lacks certain permission
                if (!req.permission.has(new util_1.Permissions(perm)))
                    throw perm === "VIEW_CHANNEL" ? util_1.DiscordApiErrors.MISSING_ACCESS : util_1.DiscordApiErrors.MISSING_PERMISSIONS;
                req.permission.assertMfa(perm);
            });
        }
        if (opts.right) {
            const required = new util_1.Rights(opts.right);
            req.rights = req.user?.id === req.user_id && req.user.rights !== undefined ? await (0, util_1.effectiveRights)(req.user_id, req.user.rights) : await (0, util_1.getRights)(req.user_id);
            if (!req.rights || !req.rights.has(required)) {
                throw util_1.SpacebarApiErrors.MISSING_RIGHTS.withParams(opts.right);
            }
        }
        if (req.isAuthenticated)
            (0, staffAudit_1.watchStaffRequest)(req, res, opts.right);
        bigNumberToString(req.body);
        if (validate && !ignoredRequestSchemas.includes(opts.requestBody)) {
            if (opts.stripNulls) {
                if (opts.stripNulls === true)
                    stripNull(req.body);
                else
                    followNullPath(req.body, opts.stripNulls);
            }
            const valid = validate(req.body);
            if (!valid) {
                const fields = {};
                validate.errors?.forEach((x) => {
                    const limit = x.params.limit;
                    fields[x.instancePath.slice(1).replaceAll("/", ".")] =
                        x.keyword === "maxLength" || x.keyword === "maxItems"
                            ? { code: "BASE_TYPE_MAX_LENGTH", message: `Must be ${limit} or fewer in length.` }
                            : x.keyword === "minLength" || x.keyword === "minItems"
                                ? { code: "BASE_TYPE_MIN_LENGTH", message: `Must be ${limit} or more in length.` }
                                : { code: x.keyword, message: x.message || "" };
                });
                if (process.env.LOG_VALIDATION_ERRORS)
                    console.log(`[VALIDATION ERROR] ${req.method} ${req.originalUrl} - SCHEMA='${opts.requestBody}' -`, validate?.errors);
                throw (0, util_1.FieldErrors)(fields, validate.errors);
            }
        }
        next();
    };
}
//# sourceMappingURL=Route.js.map