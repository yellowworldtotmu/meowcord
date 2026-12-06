"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateProfileWidgetSelection = validateProfileWidgetSelection;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const MAX_WIDGETS = 12;
const MAX_WIDGET_SIZE = 16 * 1024;
async function validateProfileWidgetSelection(user_id, widgets) {
    if (!Array.isArray(widgets) || widgets.length > MAX_WIDGETS)
        throw (0, util_1.FieldErrors)({
            widgets: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Must be between 0 and ${MAX_WIDGETS} in length.`,
            },
        });
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, profile_widgets: true },
    });
    const existing = new Set((user.profile_widgets ?? []).map((x) => x.id));
    const next = await Promise.all(widgets.map(async (widget, i) => {
        const { id, data } = (widget ?? {});
        const invalid = (message = "Invalid widget.") => (0, util_1.FieldErrors)({ [`widgets.${i}.data`]: { code: "BASE_TYPE_INVALID", message } });
        if (typeof data?.type !== "string" || JSON.stringify(data).length > MAX_WIDGET_SIZE)
            throw invalid();
        const oversized = (0, UserFieldCaps_1.findOversizedField)(data, UserFieldCaps_1.UserFieldCaps.widgetText, UserFieldCaps_1.UserFieldCaps.widgetItems);
        if (oversized !== null)
            throw (0, util_1.FieldErrors)({
                [`widgets.${i}.data${oversized ? `.${oversized}` : ""}`]: {
                    code: "BASE_TYPE_MAX_LENGTH",
                    message: `Text must be ${UserFieldCaps_1.UserFieldCaps.widgetText} or fewer in length, and lists ${UserFieldCaps_1.UserFieldCaps.widgetItems} or fewer items.`,
                },
            });
        if (data.type === "application") {
            const app = typeof data.application_id === "string" &&
                (await database_1.Application.findOne({
                    where: { id: data.application_id },
                    select: { id: true, owner_id: true, widget_public: true, widget_config: true },
                }));
            if (!app || !(0, ApplicationWidgets_1.isWidgetComplete)(app.widget_config))
                throw invalid("This application has no profile widget.");
            if (!(await (0, ApplicationWidgets_1.canUseWidget)(app, user_id)))
                throw invalid("Only the application's owner can add this widget.");
        }
        const widgetData = data.type === "application" ? { type: data.type, application_id: data.application_id } : data;
        return {
            id: typeof id === "string" && existing.has(id) ? id : util_1.Snowflake.generate(),
            data: widgetData,
        };
    }));
    if (new Set(next.filter((x) => x.data.type === "application").map((x) => x.data.application_id)).size !== next.filter((x) => x.data.type === "application").length)
        throw (0, util_1.FieldErrors)({
            widgets: {
                code: "BASE_TYPE_INVALID",
                message: "Each application widget can only be added once.",
            },
        });
    return next;
}
//# sourceMappingURL=ProfileWidgetSelection.js.map