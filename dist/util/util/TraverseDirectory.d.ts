import { Server } from "lambert-server";
import { Router } from "express";
export type BundledRoutes = Record<string, [file: string, module: unknown][]>;
export declare function useBundledRoutes(routes: BundledRoutes): void;
export declare function registerRoutes(server: Server, root: string, destRouter?: Router | undefined): Promise<(Router | undefined)[]>;
//# sourceMappingURL=TraverseDirectory.d.ts.map