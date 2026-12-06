"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StickerPackCuration1791950314629 = void 0;
const columns = [
    ["sticker_packs", "position", `integer NOT NULL DEFAULT (0)`],
    ["sticker_packs", "hidden", `boolean NOT NULL DEFAULT (0)`],
    ["stickers", "pack_upload", `boolean NOT NULL DEFAULT (0)`],
];
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class StickerPackCuration1791950314629 {
    name = "StickerPackCuration1791950314629";
    async up(queryRunner) {
        for (const [table, name, definition] of columns)
            if (!(await hasColumn(queryRunner, table, name)))
                await queryRunner.query(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${definition}`);
    }
    async down(queryRunner) {
        for (const [table, name] of columns)
            if (await hasColumn(queryRunner, table, name))
                await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN "${name}"`);
    }
}
exports.StickerPackCuration1791950314629 = StickerPackCuration1791950314629;
//# sourceMappingURL=1791950314629-StickerPackCuration.js.map