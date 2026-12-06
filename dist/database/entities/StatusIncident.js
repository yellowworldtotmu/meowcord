"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusIncident = exports.RESOLVED_INCIDENT_STATES = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
exports.RESOLVED_INCIDENT_STATES = ["resolved", "completed"];
let StatusIncident = class StatusIncident extends BaseClass_1.BaseClass {
    name;
    impact = "none";
    status = "investigating";
    updates = [];
    component_ids = [];
    // maintenance windows only
    scheduled_for;
    scheduled_until;
    created_at = new Date();
    updated_at = new Date();
    resolved_at;
    get is_maintenance() {
        return this.impact === "maintenance";
    }
};
exports.StatusIncident = StatusIncident;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StatusIncident.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: "none" }),
    tslib_1.__metadata("design:type", String)
], StatusIncident.prototype, "impact", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_status_incident_status"),
    (0, typeorm_1.Column)({ type: "varchar", default: "investigating" }),
    tslib_1.__metadata("design:type", String)
], StatusIncident.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], StatusIncident.prototype, "updates", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true, default: [] }),
    tslib_1.__metadata("design:type", Array)
], StatusIncident.prototype, "component_ids", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StatusIncident.prototype, "scheduled_for", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StatusIncident.prototype, "scheduled_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StatusIncident.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StatusIncident.prototype, "updated_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StatusIncident.prototype, "resolved_at", void 0);
exports.StatusIncident = StatusIncident = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "status_incidents",
    })
], StatusIncident);
//# sourceMappingURL=StatusIncident.js.map