import { Badge } from "@spacebar/database";
declare const router: import("express-serve-static-core").Router;
export declare const serializeBadge: (badge: Badge, holders?: number) => {
    id: string;
    description: string;
    icon: string;
    link: string | null;
    holders?: number | undefined;
};
export declare const resolveBadgeIcon: (body: {
    icon?: string;
    icon_data?: string;
}) => Promise<string | undefined>;
export default router;
//# sourceMappingURL=index.d.ts.map