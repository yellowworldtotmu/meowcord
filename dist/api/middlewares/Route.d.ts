import { EVENT, PermissionResolvable, Permissions, RightResolvable } from "@spacebar/util";
import { Channel } from "@spacebar/database";
import { NextFunction, Request, Response } from "express";
import { FindOptionsRelations } from "typeorm";
declare global {
    namespace Express {
        interface Request {
            permission?: Permissions;
            channel?: Channel;
        }
    }
}
export type RouteResponse = {
    status?: number;
    body?: `${string}Response`;
    headers?: Record<string, string>;
};
export type stripNulls = {
    [key: string]: true | stripNulls;
};
export interface RouteOptions {
    permission?: PermissionResolvable;
    channelRelations?: FindOptionsRelations<Channel>;
    right?: RightResolvable;
    requestBody?: `${string}Schema`;
    responses?: {
        [status: number]: {
            body?: string;
        };
    };
    stripNulls?: stripNulls | true;
    event?: EVENT | EVENT[];
    summary?: string;
    description?: string;
    query?: {
        [key: string]: {
            type: string;
            required?: boolean;
            description?: string;
            values?: string[];
            default?: unknown;
        };
    };
    deprecated?: boolean;
    spacebarOnly?: boolean;
    /**
     * @defaultValue "required"
     */
    authentication?: "never" | "optional" | "required";
    oauth2?: string[];
    allowUnverified?: boolean;
}
export declare function stripNull(obj: object): void;
export declare function followNullPath(obj1: any, nullObj: stripNulls): void;
export declare function bigNumberToString(obj1: unknown): void;
export declare function route(opts: RouteOptions): (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=Route.d.ts.map