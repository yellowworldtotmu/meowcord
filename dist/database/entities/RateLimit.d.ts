import { BaseClassWithoutId } from "./BaseClass";
export declare class RateLimit extends BaseClassWithoutId {
    id: string;
    executor_id: string;
    hits: number;
    blocked: boolean;
    expires_at: Date;
    static reserve(id: string, executor_id: string, max_hits: number, window: number): Promise<{
        admitted: boolean;
        limit: {
            id: string;
            executor_id: string;
            hits: number;
            blocked: boolean;
            expires_at: Date;
        };
    } | {
        admitted: boolean;
        limit: RateLimit | {
            id: string;
            executor_id: string;
            hits: number;
            blocked: true;
            expires_at: Date;
        };
    }>;
    static release(id: string, expires_at: Date, max_hits: number): Promise<void>;
    static addHits(entries: {
        id: string;
        executor_id: string;
        hits: number;
        window: number;
    }[]): Promise<{
        id: string;
        hits: number;
        expires_at: Date;
    }[]>;
    static hit(id: string, executor_id: string, max_hits: number, window: number): Promise<{
        id: string;
        executor_id: string;
        hits: number;
        blocked: boolean;
        expires_at: Date;
    }>;
}
//# sourceMappingURL=RateLimit.d.ts.map