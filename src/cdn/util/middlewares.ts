import { NextFunction, Response, Request } from "express";
import { isRequestSignature } from "@spacebar/util";
import { HTTPError } from "lambert-server";

export function setCacheControl(req: Request, res: Response, next: NextFunction) {
    const cacheDuration = 21600; // 6 hours
    res.setHeader("Cache-Control", `public, max-age=${cacheDuration}, s-maxage=${cacheDuration}, immutable`);
    next();
}

export function setCacheControlNotFound(req: Request, res: Response) {
    // Media that does not exist yet can be uploaded later under the same URL, so
    // a miss must not be cached (the previous 60s "immutable" header made fresh
    // uploads invisible for a minute and, for avatars, inherited 6 hours).
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.status(404).send(`${req.path.slice(0, 256)} not found`);
}

export function validateServerAuth(req: Request, res: Response, next: NextFunction) {
    if (!isRequestSignature(req.headers.signature)) throw new HTTPError("Invalid request signature");
    next();
}
