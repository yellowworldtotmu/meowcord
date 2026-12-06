import { Router } from "express";
export declare const ACTIVITY_ASSETS: string;
export interface BuiltinActivity {
    key: string;
    name: string;
    description: string;
    tags: string[];
    shelfRank: number;
    icon: string;
    assets: {
        name: string;
        file: string;
    }[];
    router: Router;
}
export type ActivityProxyTicket = {
    typ: "activity_proxy";
    uid: string;
    app: string;
    cid?: string;
};
export declare const signProxyTicket: (userId: string, applicationId: string, channelId?: string) => string;
export declare const readProxyTicket: (ticket: unknown, applicationId: string) => ActivityProxyTicket | null;
//# sourceMappingURL=common.d.ts.map