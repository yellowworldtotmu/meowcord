export declare const SCHEDULED_MESSAGE_LIMIT = 25;
export declare const SAVED_MESSAGE_LIMIT = 500;
export declare const MESSAGE_REMINDER_LIMIT = 100;
export declare const ROLLOUT_BUCKETS = 10000;
export declare const rolloutBucket: (name: string, userId: string) => number;
export declare const inRollout: (name: string, userId: string, percent: number) => boolean;
export type ApexAssignment = [number, number, number, number, number, string | undefined];
export declare function getApexExperiments(userId?: string): {
    assignments: {
        1?: undefined;
    };
} | {
    assignments: {
        1: {
            [userId]: {
                evaluation_id: null;
                assignments: ApexAssignment[];
            };
        };
    };
};
export type UserExperimentAssignment = [number, number, number, number, number, number, number, number];
export declare function getUserExperiments(userId?: string): UserExperimentAssignment[];
export declare function getGuildExperiments(guildId: string): {
    evaluation_id: null;
    assignments: ApexAssignment[];
} | undefined;
//# sourceMappingURL=ApexExperiments.d.ts.map