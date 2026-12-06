"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const reportMenus_1 = require("../../util/utility/reportMenus");
const router = (0, express_1.Router)({ mergeParams: true });
if (process.env.LOG_ROUTES !== "false")
    console.log("[Server] Registering reporting menu routes...");
router.get("/", (0, middlewares_1.route)({
    description: "[EXT] Get available reporting menu types.",
    responses: {
        200: {
            body: "ReportMenuTypeNames",
        },
    },
}), (req, res) => {
    res.json(Object.values(schemas_1.ReportMenuTypeNames));
});
for (const type of Object.values(schemas_1.ReportMenuTypeNames)) {
    router.get(`/menu/${type}`, (0, middlewares_1.route)({
        description: `Get reporting menu options for ${type} reports.`,
        query: {
            variant: {
                type: "string",
                required: false,
                description: "Version variant of the menu to retrieve (max 256 characters, default active)",
            },
        },
        responses: {
            200: {
                body: "ReportingMenuResponse",
            },
            204: {},
        },
        spacebarOnly: false, // Maps to /reporting/menu/:id
    }), (req, res) => {
        res.json((0, reportMenus_1.getReportingMenu)(type));
    });
    if (process.env.LOG_ROUTES !== "false")
        console.log(`[Server] Route /reporting/menu/${type} registered (reports).`);
    // noinspection JSUnusedLocalSymbols - TODO: implement
    router.post(`/${type}`, (0, middlewares_1.route)({
        description: `Submit a ${type} report to the instance staff.`,
        requestBody: "CreateReportSchema",
        responses: {
            200: {
                body: "CreateReportResponse",
            },
            204: {},
        },
        spacebarOnly: false, // Maps to /reporting/:id
    }), async (req, res) => {
        const body = req.body;
        if (body.name !== type)
            throw (0, util_1.FieldErrors)({
                name: {
                    message: `Expected report type ${type} but got ${body.name}`,
                    code: "INVALID_REPORT_TYPE",
                },
            });
        const menuData = (0, reportMenus_1.getReportingMenu)(type);
        (0, reportMenus_1.validateReportMenu)(body, menuData);
        const requireFields = (obj, fields) => {
            const missingFields = [];
            for (const field of fields)
                if (!(field in obj))
                    missingFields.push(field);
            if (missingFields.length > 0)
                throw (0, util_1.FieldErrors)(Object.fromEntries(missingFields.map((f) => [
                    f,
                    {
                        message: `Missing required field ${f}.`,
                        code: "MISSING_FIELD",
                    },
                ])));
        };
        switch (type) {
            case schemas_1.ReportMenuType.GUILD:
            case schemas_1.ReportMenuType.GUILD_DISCOVERY:
                requireFields(body, ["guild_id"]);
                break;
            case schemas_1.ReportMenuType.GUILD_DIRECTORY_ENTRY:
                requireFields(body, ["guild_id", "channel_id"]);
                break;
            case schemas_1.ReportMenuType.GUILD_SCHEDULED_EVENT:
                requireFields(body, ["guild_id", "guild_scheduled_event_id"]);
                break;
            case schemas_1.ReportMenuType.MESSAGE:
                requireFields(body, ["channel_id", "message_id"]);
                // NOTE: is body.guild_id set if the channel is in a guild? is body.user_id ever set????
                break;
            case schemas_1.ReportMenuType.STAGE_CHANNEL:
                requireFields(body, ["channel_id", "guild_id", "stage_instance_id"]);
                break;
            case schemas_1.ReportMenuType.FIRST_DM:
                requireFields(body, ["channel_id", "message_id"]);
                break;
            case schemas_1.ReportMenuType.USER:
                if (!body.user_id && !body.reported_user_id)
                    requireFields(body, ["user_id"]);
                break;
            case schemas_1.ReportMenuType.APPLICATION:
                requireFields(body, ["application_id"]);
                break;
            case schemas_1.ReportMenuType.WIDGET:
                requireFields(body, ["user_id", "widget_id"]);
                break;
            default:
                throw new HTTPError_1.HTTPError("Unknown report menu type", 400);
        }
        const report = await (0, util_2.createReport)(type, body, req.user_id, menuData);
        res.json({ report_id: report.id, id: report.id });
    });
    if (process.env.LOG_ROUTES !== "false")
        console.log(`[Server] Route /reporting/${type} registered (reports).`);
}
exports.default = router;
//# sourceMappingURL=index.js.map