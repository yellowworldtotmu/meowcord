"use strict";
var Relationship_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Relationship = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
let Relationship = Relationship_1 = class Relationship extends BaseClass_1.BaseClass {
    from_id;
    from;
    to_id;
    to;
    nickname;
    type;
    user_ignored;
    note;
    stranger_request;
    is_spam_request;
    since;
    /** Whether either user blocked the other. */
    static async isBlockedBetween(a, b) {
        return Relationship_1.exists({
            where: [
                { from_id: a, to_id: b, type: schemas_1.RelationshipType.BLOCKED },
                { from_id: b, to_id: a, type: schemas_1.RelationshipType.BLOCKED },
            ],
        });
    }
    /** The users among others who blocked userId, or whom userId blocked. */
    static async blockedAmong(userId, others) {
        if (!others.length)
            return new Set();
        const rows = await Relationship_1.find({
            where: [
                { from_id: userId, to_id: (0, typeorm_1.In)(others), type: schemas_1.RelationshipType.BLOCKED },
                { from_id: (0, typeorm_1.In)(others), to_id: userId, type: schemas_1.RelationshipType.BLOCKED },
            ],
            select: { from_id: true, to_id: true },
        });
        return new Set(rows.map((row) => (row.from_id === userId ? row.to_id : row.from_id)));
    }
    toPublicRelationship() {
        return {
            id: this.to?.id || this.to_id,
            type: this.type,
            nickname: this.nickname ?? null,
            user: this.to?.toPartialUser(),
            user_ignored: this.user_ignored,
            note: this.note ?? undefined,
            stranger_request: this.stranger_request,
            is_spam_request: this.is_spam_request,
            origin_application_id: undefined, // we dont support this oauth behavior yet
            since: this.since,
        };
    }
    toPartialRelationship() {
        return {
            id: this.to?.id ?? this.to_id,
            nickname: this.nickname ?? null,
            type: this.type,
            user_ignored: this.user_ignored,
            since: this.since,
            stranger_request: this.stranger_request,
        };
    }
};
exports.Relationship = Relationship;
tslib_1.__decorate([
    (0, typeorm_1.Column)({}),
    tslib_1.__metadata("design:type", String)
], Relationship.prototype, "from_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "from_id", foreignKeyConstraintName: "FK_relationship_from_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Relationship.prototype, "from", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({}),
    (0, typeorm_1.Index)("IDX_relationships_to_id"),
    tslib_1.__metadata("design:type", String)
], Relationship.prototype, "to_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "to_id", foreignKeyConstraintName: "FK_relationship_to_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Relationship.prototype, "to", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Relationship.prototype, "nickname", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Relationship.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Relationship.prototype, "user_ignored", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Relationship.prototype, "note", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Relationship.prototype, "stranger_request", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Relationship.prototype, "is_spam_request", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], Relationship.prototype, "since", void 0);
exports.Relationship = Relationship = Relationship_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "relationships",
    }),
    (0, typeorm_1.Index)(["from_id", "to_id"], { unique: true })
], Relationship);
//# sourceMappingURL=Relationship.js.map