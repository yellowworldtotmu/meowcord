"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamSession = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Stream_1 = require("./Stream");
let StreamSession = class StreamSession extends BaseClass_1.BaseClass {
    stream_id;
    stream;
    user_id;
    user;
    token;
    // this is for gateway session
    session_id;
    used;
};
exports.StreamSession = StreamSession;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StreamSession.prototype, "stream_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "stream_id", foreignKeyConstraintName: "FK_stream_session_stream_id" }),
    (0, typeorm_1.ManyToOne)(() => Stream_1.Stream, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Stream_1.Stream)
], StreamSession.prototype, "stream", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StreamSession.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_stream_session_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], StreamSession.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StreamSession.prototype, "token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StreamSession.prototype, "session_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], StreamSession.prototype, "used", void 0);
exports.StreamSession = StreamSession = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "stream_sessions",
    })
], StreamSession);
//# sourceMappingURL=StreamSession.js.map