export declare const DEFAULT_INSTANCE_NAME = "Meowcord";
export declare class ClientConfiguration {
    useTestClient: boolean;
    instanceName: string;
    icon: string | null;
    logo: string | null;
    helpUrl: string | null;
    activityApplicationHost: string | null;
    loadingTips: string[] | null;
    loadingSvg: string | null;
    experiments: Record<string, number>;
    userExperiments: Record<string, Record<string, number>>;
    guildExperiments: Record<string, Record<string, number>>;
    rolloutExperiments: Record<string, {
        percent: number;
        variant: number;
    }>;
}
//# sourceMappingURL=ClientConfiguration.d.ts.map