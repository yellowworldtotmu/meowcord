"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemotePublicFlags1792881193725 = void 0;
const REMOTE_PUBLIC_FLAGS = 1073742272;
class RemotePublicFlags1792881193725 {
    name = "RemotePublicFlags1792881193725";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "users" SET "public_flags" = "public_flags" & ${REMOTE_PUBLIC_FLAGS} WHERE "federated_instance" IS NOT NULL AND ("public_flags" & ${REMOTE_PUBLIC_FLAGS}) <> "public_flags"`);
    }
    async down() { }
}
exports.RemotePublicFlags1792881193725 = RemotePublicFlags1792881193725;
//# sourceMappingURL=1792881193725-RemotePublicFlags.js.map