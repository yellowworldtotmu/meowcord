import { BaseEntity, EntityManager } from "typeorm";
import type { QueryDeepPartialEntity } from "typeorm/query-builder/QueryPartialEntity";
export declare class FederationState extends BaseEntity {
    id: string;
    document: string | null;
    signature: string | null;
    key_id: string | null;
    sequence: string | null;
    issued_at: Date | null;
    expires_at: Date | null;
    accepted_at: Date | null;
    last_fetch_at: Date | null;
    last_error: string | null;
    announced_at: Date | null;
    announce_status: string | null;
    announce_error: string | null;
}
export declare class FederationPeer extends BaseEntity {
    id: string;
    public_key: string | null;
    well_known: string | null;
    discovery: string | null;
    fetched_at: Date | null;
    error: string | null;
}
export type FederationBlockKind = "instance" | "guild" | "user";
export declare class FederationBlock extends BaseEntity {
    id: string;
    kind: FederationBlockKind;
    target: string;
    reason: string;
    created_at: Date;
    created_by: string | null;
}
export declare class FederatedObject extends BaseEntity {
    canonical: string;
    local_id: string;
    instance: string;
    created_at: Date;
}
export declare class FederationDelivery extends BaseEntity {
    instance: string;
    queued: number;
    delivered: string;
    dropped: string;
    last_attempt_at: Date | null;
    last_success_at: Date | null;
    last_error: string | null;
    failing_since: Date | null;
    unreachable_at: Date | null;
    static addCounts(instance: string, added: {
        delivered?: number;
        dropped?: number;
        queued?: number;
    }, fields?: QueryDeepPartialEntity<FederationDelivery>, manager?: EntityManager): Promise<void>;
}
export declare class FederationOutboxEvent extends BaseEntity {
    id: string;
    instance: string;
    wire: string;
    created_at: Date;
}
export declare class FederationInboxEvent extends BaseEntity {
    sender: string;
    event_id: string;
    received_at: Date;
}
export declare class FederationVerifiedGuild extends BaseEntity {
    id: string;
    instance: string;
    verified_at: Date;
    verified_by: string | null;
}
export declare class FederatedE2eeKeys extends BaseEntity {
    user_id: string;
    instance: string;
    keys: string;
    fetched_at: Date;
}
export type FederationMoveStatus = "pending" | "running" | "applied" | "unverified" | "refused";
export declare class FederationMove extends BaseEntity {
    id: string;
    from_id: string;
    to_id: string;
    at: Date;
    source: string;
    status: FederationMoveStatus;
    detail: string | null;
    proof: string | null;
    proof_kind: string | null;
    previous_key: string | null;
    public_key: string | null;
    counts: string | null;
    created_at: Date;
    applied_at: Date | null;
}
export declare class FederationInstanceKey extends BaseEntity {
    instance: string;
    public_key: string;
    source: string;
    seen_at: Date;
}
//# sourceMappingURL=Federation.d.ts.map