"use strict";
var FederationDelivery_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.FederationInstanceKey = exports.FederationMove = exports.FederatedE2eeKeys = exports.FederationVerifiedGuild = exports.FederationInboxEvent = exports.FederationOutboxEvent = exports.FederationDelivery = exports.FederatedObject = exports.FederationBlock = exports.FederationPeer = exports.FederationState = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let FederationState = class FederationState extends typeorm_1.BaseEntity {
    id;
    document;
    signature;
    key_id;
    sequence;
    issued_at;
    expires_at;
    accepted_at;
    last_fetch_at;
    last_error;
    announced_at;
    announce_status;
    announce_error;
};
exports.FederationState = FederationState;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationState.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "document", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "signature", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "key_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "sequence", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "issued_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "expires_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "accepted_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "last_fetch_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "last_error", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "announced_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "announce_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationState.prototype, "announce_error", void 0);
exports.FederationState = FederationState = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_state" })
], FederationState);
let FederationPeer = class FederationPeer extends typeorm_1.BaseEntity {
    id;
    public_key;
    well_known;
    discovery;
    fetched_at;
    error;
};
exports.FederationPeer = FederationPeer;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationPeer.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationPeer.prototype, "public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationPeer.prototype, "well_known", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationPeer.prototype, "discovery", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationPeer.prototype, "fetched_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationPeer.prototype, "error", void 0);
exports.FederationPeer = FederationPeer = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_peers" })
], FederationPeer);
let FederationBlock = class FederationBlock extends typeorm_1.BaseEntity {
    id;
    kind;
    target;
    reason;
    created_at;
    created_by;
};
exports.FederationBlock = FederationBlock;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], FederationBlock.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationBlock.prototype, "kind", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationBlock.prototype, "target", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], FederationBlock.prototype, "reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationBlock.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationBlock.prototype, "created_by", void 0);
exports.FederationBlock = FederationBlock = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_blocks" }),
    (0, typeorm_1.Index)("IDX_federation_blocks_target", ["kind", "target"], { unique: true })
], FederationBlock);
let FederatedObject = class FederatedObject extends typeorm_1.BaseEntity {
    canonical;
    local_id;
    instance;
    created_at;
};
exports.FederatedObject = FederatedObject;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederatedObject.prototype, "canonical", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federated_objects_local_id", { unique: true }),
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederatedObject.prototype, "local_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federated_objects_instance"),
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederatedObject.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federated_objects_created_at"),
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederatedObject.prototype, "created_at", void 0);
exports.FederatedObject = FederatedObject = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federated_objects" })
], FederatedObject);
let FederationDelivery = FederationDelivery_1 = class FederationDelivery extends typeorm_1.BaseEntity {
    instance;
    queued;
    delivered;
    dropped;
    last_attempt_at;
    last_success_at;
    last_error;
    failing_since;
    unreachable_at;
    static async addCounts(instance, added, fields = {}, manager = FederationDelivery_1.getRepository().manager) {
        await manager.query(`INSERT INTO "federation_deliveries" ("instance", "queued", "delivered", "dropped") VALUES ($1, 0, 0, 0) ON CONFLICT ("instance") DO NOTHING`, [
            instance,
        ]);
        await manager
            .createQueryBuilder()
            .update(FederationDelivery_1)
            .set({
            ...fields,
            delivered: () => `"delivered" + :delivered`,
            dropped: () => `"dropped" + :dropped`,
            ...(added.queued !== undefined && { queued: () => `"queued" + :queued` }),
        })
            .where(`"instance" = :instance`, { instance })
            .setParameters({ delivered: added.delivered ?? 0, dropped: added.dropped ?? 0, queued: added.queued ?? 0 })
            .execute();
    }
};
exports.FederationDelivery = FederationDelivery;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationDelivery.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], FederationDelivery.prototype, "queued", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", default: 0 }),
    tslib_1.__metadata("design:type", String)
], FederationDelivery.prototype, "delivered", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", default: 0 }),
    tslib_1.__metadata("design:type", String)
], FederationDelivery.prototype, "dropped", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationDelivery.prototype, "last_attempt_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationDelivery.prototype, "last_success_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationDelivery.prototype, "last_error", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationDelivery.prototype, "failing_since", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationDelivery.prototype, "unreachable_at", void 0);
exports.FederationDelivery = FederationDelivery = FederationDelivery_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_deliveries" })
], FederationDelivery);
let FederationOutboxEvent = class FederationOutboxEvent extends typeorm_1.BaseEntity {
    id;
    instance;
    wire;
    created_at;
};
exports.FederationOutboxEvent = FederationOutboxEvent;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], FederationOutboxEvent.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationOutboxEvent.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], FederationOutboxEvent.prototype, "wire", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationOutboxEvent.prototype, "created_at", void 0);
exports.FederationOutboxEvent = FederationOutboxEvent = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_outbox" }),
    (0, typeorm_1.Index)("IDX_federation_outbox_instance_id", ["instance", "id"])
], FederationOutboxEvent);
let FederationInboxEvent = class FederationInboxEvent extends typeorm_1.BaseEntity {
    sender;
    event_id;
    received_at;
};
exports.FederationInboxEvent = FederationInboxEvent;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationInboxEvent.prototype, "sender", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationInboxEvent.prototype, "event_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federation_inbox_events_received_at"),
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationInboxEvent.prototype, "received_at", void 0);
exports.FederationInboxEvent = FederationInboxEvent = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_inbox_events" })
], FederationInboxEvent);
let FederationVerifiedGuild = class FederationVerifiedGuild extends typeorm_1.BaseEntity {
    id;
    instance;
    verified_at;
    verified_by;
};
exports.FederationVerifiedGuild = FederationVerifiedGuild;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationVerifiedGuild.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationVerifiedGuild.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationVerifiedGuild.prototype, "verified_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationVerifiedGuild.prototype, "verified_by", void 0);
exports.FederationVerifiedGuild = FederationVerifiedGuild = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_verified_guilds" })
], FederationVerifiedGuild);
let FederatedE2eeKeys = class FederatedE2eeKeys extends typeorm_1.BaseEntity {
    user_id;
    instance;
    keys;
    fetched_at;
};
exports.FederatedE2eeKeys = FederatedE2eeKeys;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederatedE2eeKeys.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federated_e2ee_keys_instance"),
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederatedE2eeKeys.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], FederatedE2eeKeys.prototype, "keys", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederatedE2eeKeys.prototype, "fetched_at", void 0);
exports.FederatedE2eeKeys = FederatedE2eeKeys = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federated_e2ee_keys" })
], FederatedE2eeKeys);
let FederationMove = class FederationMove extends typeorm_1.BaseEntity {
    id;
    from_id;
    to_id;
    at;
    source;
    status;
    detail;
    proof;
    proof_kind;
    previous_key;
    public_key;
    counts;
    created_at;
    applied_at;
};
exports.FederationMove = FederationMove;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], FederationMove.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federation_moves_from_id"),
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationMove.prototype, "from_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_federation_moves_to_id"),
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationMove.prototype, "to_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationMove.prototype, "at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationMove.prototype, "source", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationMove.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "detail", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "proof", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "proof_kind", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "previous_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "counts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationMove.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FederationMove.prototype, "applied_at", void 0);
exports.FederationMove = FederationMove = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_moves" }),
    (0, typeorm_1.Index)("IDX_federation_moves_route", ["from_id", "to_id", "at"], { unique: true })
], FederationMove);
let FederationInstanceKey = class FederationInstanceKey extends typeorm_1.BaseEntity {
    instance;
    public_key;
    source;
    seen_at;
};
exports.FederationInstanceKey = FederationInstanceKey;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationInstanceKey.prototype, "instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationInstanceKey.prototype, "public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], FederationInstanceKey.prototype, "source", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FederationInstanceKey.prototype, "seen_at", void 0);
exports.FederationInstanceKey = FederationInstanceKey = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "federation_instance_keys" })
], FederationInstanceKey);
//# sourceMappingURL=Federation.js.map