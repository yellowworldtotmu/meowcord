import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { PartialRelationshipSchema, RelationshipType } from "@spacebar/schemas";
export declare class Relationship extends BaseClass {
    from_id: string;
    from: User;
    to_id: string;
    to: User;
    nickname?: string;
    type: RelationshipType;
    user_ignored: boolean;
    note?: string | null;
    stranger_request?: boolean;
    is_spam_request: boolean;
    since?: Date;
    /** Whether either user blocked the other. */
    static isBlockedBetween(a: string, b: string): Promise<boolean>;
    /** The users among others who blocked userId, or whom userId blocked. */
    static blockedAmong(userId: string, others: string[]): Promise<Set<string>>;
    toPublicRelationship(): {
        id: string;
        type: RelationshipType;
        nickname: string | null;
        user: import("@spacebar/schemas").PartialUser;
        user_ignored: boolean;
        note: string | undefined;
        stranger_request: boolean | undefined;
        is_spam_request: boolean;
        origin_application_id: undefined;
        since: Date | undefined;
    };
    toPartialRelationship(): PartialRelationshipSchema;
}
//# sourceMappingURL=Relationship.d.ts.map