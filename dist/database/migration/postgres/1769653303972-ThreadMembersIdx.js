"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThreadMembersIdx1769653303972 = void 0;
class ThreadMembersIdx1769653303972 {
    name = "ThreadMembersIdx1769653303972";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE public.thread_members RENAME COLUMN member_id TO member_idx;`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE public.thread_members RENAME COLUMN member_idx TO member_id;`);
    }
}
exports.ThreadMembersIdx1769653303972 = ThreadMembersIdx1769653303972;
//# sourceMappingURL=1769653303972-ThreadMembersIdx.js.map