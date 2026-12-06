import { OptionsJson } from "body-parser";
import { NextFunction, Request, Response } from "express";
export declare function BodyParser(opts?: OptionsJson): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
//# sourceMappingURL=BodyParser.d.ts.map