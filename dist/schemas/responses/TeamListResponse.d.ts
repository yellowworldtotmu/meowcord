import { Snowflake } from "@spacebar/schemas";
export interface Team {
    id: Snowflake;
    name: string;
    icon: string | null;
    owner_user_id: Snowflake;
}
export type TeamListResponse = Team[];
//# sourceMappingURL=TeamListResponse.d.ts.map