"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamMemberRole = exports.TeamMemberState = void 0;
var TeamMemberState;
(function (TeamMemberState) {
    TeamMemberState[TeamMemberState["INVITED"] = 1] = "INVITED";
    TeamMemberState[TeamMemberState["ACCEPTED"] = 2] = "ACCEPTED";
})(TeamMemberState || (exports.TeamMemberState = TeamMemberState = {}));
var TeamMemberRole;
(function (TeamMemberRole) {
    TeamMemberRole["ADMIN"] = "admin";
    TeamMemberRole["DEVELOPER"] = "developer";
    TeamMemberRole["READ_ONLY"] = "read_only";
})(TeamMemberRole || (exports.TeamMemberRole = TeamMemberRole = {}));
//# sourceMappingURL=Team.js.map