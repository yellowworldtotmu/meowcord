import { User } from "@spacebar/database";
declare const router: import("express-serve-static-core").Router;
export declare const pickOwner: (user: User | null | undefined, id: string) => {
    id: string;
    username: string;
    discriminator: string;
    global_name: string | null;
    avatar: string | null;
} | {
    username?: undefined;
    discriminator?: undefined;
    global_name?: undefined;
    avatar?: undefined;
    id: string;
};
export default router;
//# sourceMappingURL=index.d.ts.map