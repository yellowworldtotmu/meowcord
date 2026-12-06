"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidRegistrationToken = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let ValidRegistrationToken = class ValidRegistrationToken extends typeorm_1.BaseEntity {
    token;
    created_at = new Date();
    expires_at;
};
exports.ValidRegistrationToken = ValidRegistrationToken;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], ValidRegistrationToken.prototype, "token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], ValidRegistrationToken.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], ValidRegistrationToken.prototype, "expires_at", void 0);
exports.ValidRegistrationToken = ValidRegistrationToken = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "valid_registration_tokens",
    })
], ValidRegistrationToken);
//# sourceMappingURL=ValidRegistrationTokens.js.map