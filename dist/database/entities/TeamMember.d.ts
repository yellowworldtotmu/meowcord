import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { TeamMemberRole, TeamMemberState } from "@spacebar/schemas";
export declare class TeamMember extends BaseClass {
    membership_state: TeamMemberState;
    permissions: string[];
    role: TeamMemberRole;
    team_id: string;
    team: import("./Team").Team;
    user_id: string;
    user: User;
}
//# sourceMappingURL=TeamMember.d.ts.map