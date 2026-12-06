import { Router } from "express";
import { Channel } from "@spacebar/database";
declare const router: Router;
export declare const stageModerator: (userId: string, channelId: string) => Promise<{
    channel: Channel;
    permissions: import("@spacebar/util").Permissions;
    moderator: boolean;
}>;
export default router;
//# sourceMappingURL=index.d.ts.map