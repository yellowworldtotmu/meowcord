import { Router } from "express";
import multer from "multer";
import { PublicMessage } from "@spacebar/schemas";
declare const router: Router;
/** Resolve each interaction author once per page and expose public fields only. */
export declare function fillInteractionUsers(messages: PublicMessage[]): Promise<void>;
export declare const messageUpload: multer.Multer;
export default router;
//# sourceMappingURL=index.d.ts.map