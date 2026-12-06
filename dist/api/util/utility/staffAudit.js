"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.areaOf = exports.isAdminPath = exports.STAFF_ROUTE_RIGHTS = exports.STAFF_AUDIT_ACTIONS = void 0;
exports.routePattern = routePattern;
exports.summarizeBody = summarizeBody;
exports.staffTarget = staffTarget;
exports.recordStaffAction = recordStaffAction;
exports.recordStaffRequest = recordStaffRequest;
exports.watchStaffRequest = watchStaffRequest;
exports.noteRightsBypass = noteRightsBypass;
exports.permitted = permitted;
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const adminTargets_1 = require("./adminTargets");
exports.STAFF_AUDIT_ACTIONS = [
    schemas_1.AuditLogEvents.ADMIN_USER_CUSTOMIZATION,
    schemas_1.AuditLogEvents.ADMIN_OFFICIAL_MESSAGE_SEND,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ACTION,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_CREATE,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_UPDATE,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_DELETE,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_ASSIGN,
    schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_REMOVE,
];
exports.STAFF_ROUTE_RIGHTS = new Set([
    "OPERATOR",
    "MANAGE_USERS",
    "MANAGE_GUILDS",
    "MANAGE_MESSAGES",
    "CREATE_REGISTRATION_TOKENS",
    "MODERATE_USERS",
    "SUPPORT_USERS",
    "MANAGE_STAFF",
]);
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SECRET_KEY = /pass|token|secret|key|code|otp|mfa|email|phone|content|body|bio|avatar|banner|icon|image|svg|file|data/i;
const TARGET_PARAMS = ["user_id", "member_id", "guild_id", "report_id", "action_id", "incident_id", "violation_id", "role_id", "ban_id", "channel_id", "message_id"];
const SNOWFLAKE = /^\d{1,20}$/;
const isAdminPath = (path) => /^\/api(\/v\d+)?\/admin(\/|$)/.test(path);
exports.isAdminPath = isAdminPath;
function routePattern(req) {
    const path = (req.originalUrl ?? req.url ?? "").split("?")[0];
    const params = Object.entries((req.params ?? {}));
    return path
        .replace(/^\/api(\/v\d+)?/, "")
        .split("/")
        .map((segment) => {
        const decoded = (() => {
            try {
                return decodeURIComponent(segment);
            }
            catch {
                return segment;
            }
        })();
        const match = params.find(([, value]) => value && value === decoded);
        return match ? `:${match[0]}` : segment;
    })
        .join("/");
}
function summarizeBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body))
        return [];
    return Object.entries(body)
        .slice(0, 40)
        .map(([rawKey, value]) => {
        const key = rawKey.slice(0, 64);
        if (SECRET_KEY.test(rawKey))
            return { key, new_value: "[redacted]" };
        if (value === null || typeof value === "boolean" || typeof value === "number")
            return { key, new_value: value };
        if (typeof value === "string")
            return { key, new_value: value.length > 200 ? `${value.slice(0, 200)}…` : value };
        if (Array.isArray(value) && value.every((item) => typeof item === "string" || typeof item === "number"))
            return {
                key,
                new_value: [
                    ...value.slice(0, 100).map((item) => (typeof item === "string" && item.length > 200 ? `${item.slice(0, 200)}…` : item)),
                    ...(value.length > 100 ? [`+${value.length - 100}`] : []),
                ],
            };
        return { key, new_value: "[object]" };
    });
}
function staffTarget(req) {
    const params = (req.params ?? {});
    for (const name of TARGET_PARAMS) {
        const value = params[name];
        if (value && SNOWFLAKE.test(value))
            return value;
    }
    return undefined;
}
const areaOf = (pattern) => (pattern.startsWith("/admin") ? (pattern.split("/")[2] ?? "overview") : (pattern.split("/")[1] ?? "other"));
exports.areaOf = areaOf;
async function recordStaffAction(input) {
    const reason = Array.isArray(input.reason) ? input.reason[0] : input.reason;
    await database_1.AuditLog.create({
        user_id: input.actor_id,
        target_id: input.target_id && SNOWFLAKE.test(input.target_id) ? input.target_id : undefined,
        action_type: input.action_type ?? schemas_1.AuditLogEvents.ADMIN_STAFF_ACTION,
        options: { ...input.options, action: input.action, area: input.area },
        changes: input.changes ?? [],
        reason: reason ? reason.slice(0, 512) : undefined,
    })
        .save()
        .catch((error) => console.error("[StaffAudit] failed to write entry", error));
}
function recordStaffRequest(req, extra = {}) {
    const pattern = routePattern(req);
    const params = Object.entries((req.params ?? {}))
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => `${name}=${value}`)
        .join(",");
    const header = req.headers?.["x-audit-log-reason"];
    return recordStaffAction({
        actor_id: req.user_id,
        action: `${req.method} ${pattern}`,
        area: (0, exports.areaOf)(pattern),
        target_id: staffTarget(req),
        changes: summarizeBody(req.body),
        reason: typeof header === "string" ? database_1.AuditLog.decodeReason(header) : typeof req.body?.reason === "string" ? req.body.reason : undefined,
        ...extra,
        options: { ...(params ? { params } : {}), ...extra.options },
    });
}
function watchStaffRequest(req, res, right) {
    if (!req.user_id || !MUTATING.has(req.method))
        return;
    const path = (req.originalUrl ?? "").split("?")[0];
    if (!(0, exports.isAdminPath)(path) && !(typeof right === "string" && exports.STAFF_ROUTE_RIGHTS.has(right)))
        return;
    res.on("finish", () => {
        if (res.statusCode >= 400 || res.locals?.staffAudited)
            return;
        (0, util_1.trackBackground)(recordStaffRequest(req, { options: { status: String(res.statusCode) } }));
    });
}
async function noteRightsBypass(req, right, target_id) {
    if (target_id && target_id !== req.user_id)
        await (0, adminTargets_1.assertCanActOnUser)(req, target_id);
    const res = req.res;
    if (!res || res.locals.staffBypass)
        return;
    res.locals.staffBypass = true;
    res.on("finish", () => {
        if (res.statusCode >= 400 || res.locals.staffAudited)
            return;
        (0, util_1.trackBackground)(recordStaffRequest(req, { target_id: target_id ?? staffTarget(req), options: { right, status: String(res.statusCode) } }));
    });
}
async function permitted(check) {
    try {
        return Boolean(await check());
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=staffAudit.js.map