import { SecurityKey } from "@spacebar/database";
export declare const serializeAuthenticator: (key: SecurityKey) => {
    id: string;
    type: number;
    name: string;
    last_used: null;
    cred_id: string;
};
declare const router: import("express-serve-static-core").Router;
export default router;
//# sourceMappingURL=index.d.ts.map