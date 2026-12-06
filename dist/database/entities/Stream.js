"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stream = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Channel_1 = require("./Channel");
let Stream = class Stream extends BaseClass_1.BaseClass {
    owner_id;
    owner;
    channel_id;
    channel;
    endpoint;
};
exports.Stream = Stream;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Stream.prototype, "owner_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "owner_id", foreignKeyConstraintName: "FK_stream_owner_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Stream.prototype, "owner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Stream.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_stream_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Stream.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Stream.prototype, "endpoint", void 0);
exports.Stream = Stream = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "streams",
    })
], Stream);
//# sourceMappingURL=Stream.js.map