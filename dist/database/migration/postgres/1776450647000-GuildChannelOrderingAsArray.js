"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildChannelOrderingAsArray1776450647000 = void 0;
class GuildChannelOrderingAsArray1776450647000 {
    name = "GuildChannelOrderingAsArray1776450647000";
    async up(queryRunner) {
        // spacebar was randomly adding json data into CSV values, unwrap them
        await queryRunner.query(`UPDATE guilds SET channel_ordering = REPLACE(channel_ordering, '"', '') WHERE channel_ordering ~ '"';`);
        await queryRunner.query(`UPDATE guilds SET channel_ordering = REPLACE(channel_ordering, '[', '') WHERE channel_ordering ~ '\\[';`);
        await queryRunner.query(`UPDATE guilds SET channel_ordering = REPLACE(channel_ordering, ']', '') WHERE channel_ordering ~ '\\]';`);
        await queryRunner.query(`ALTER TABLE guilds ALTER COLUMN channel_ordering TYPE int8[] USING string_to_array(channel_ordering, ',')::int8[];`);
    }
    async down(queryRunner) {
        console.log(`Migration ${this.name}.down() not implemented`);
    }
}
exports.GuildChannelOrderingAsArray1776450647000 = GuildChannelOrderingAsArray1776450647000;
//# sourceMappingURL=1776450647000-GuildChannelOrderingAsArray.js.map