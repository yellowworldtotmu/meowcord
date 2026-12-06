import { AutomodAction, AutomodAppeal, type AutomodAppealRestriction } from "@spacebar/database";
export declare const APPEAL_MESSAGE_LIMIT = 1000;
export interface AppealSubject {
    id: string;
    username?: string | null;
    join_status?: string | null;
    suspended_until?: Date | string | null;
    disabled?: boolean | null;
    flags?: number | string | bigint | null;
    account_standing?: number | null;
}
export declare const appealRestrictionOf: (user: AppealSubject, now?: number) => AutomodAppealRestriction | null;
export declare const describeRestriction: (restriction: AutomodAppealRestriction, rule: string | null | undefined, at?: Date | null) => string;
export declare function appealState(user: AppealSubject): Promise<{
    reason?: undefined;
    restricted: false;
    restriction?: undefined;
    restriction_key?: undefined;
    action?: undefined;
    until?: undefined;
    appeal?: undefined;
} | {
    restricted: true;
    restriction: AutomodAppealRestriction;
    restriction_key: string;
    action: AutomodAction | null;
    reason: string;
    until: string | null;
    appeal: AutomodAppeal | null;
}>;
export declare const publicAppealState: (state: Awaited<ReturnType<typeof appealState>>) => {
    restricted: boolean;
    restriction: AutomodAppealRestriction;
    reason: string;
    until: string | null;
    can_appeal: boolean;
    appeal: {
        status: import("@spacebar/database").AutomodAppealStatus;
        created_at: Date;
        message: string;
    } | null;
} | {
    reason?: undefined;
    restriction?: undefined;
    until?: undefined;
    restricted: boolean;
    can_appeal: boolean;
    appeal: null;
};
export declare function submitAppeal(user: AppealSubject, message: string): Promise<{
    state: {
        reason?: undefined;
        restricted: false;
        restriction?: undefined;
        restriction_key?: undefined;
        action?: undefined;
        until?: undefined;
        appeal?: undefined;
    };
    created: boolean;
} | {
    state: {
        restricted: true;
        restriction: AutomodAppealRestriction;
        restriction_key: string;
        action: AutomodAction | null;
        reason: string;
        until: string | null;
        appeal: AutomodAppeal | null;
    };
    created: boolean;
}>;
export declare function resolveAutomodAppeal(appeal: AutomodAppeal, accepted: boolean, staff_id: string): Promise<boolean>;
//# sourceMappingURL=automodAppeals.d.ts.map