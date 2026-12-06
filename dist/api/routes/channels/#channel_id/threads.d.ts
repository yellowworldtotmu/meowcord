import { Request, Response } from "express";
declare const router: import("express-serve-static-core").Router;
export declare const listArchivedThreads: (kind: "public" | "private" | "joined") => (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export default router;
//# sourceMappingURL=threads.d.ts.map