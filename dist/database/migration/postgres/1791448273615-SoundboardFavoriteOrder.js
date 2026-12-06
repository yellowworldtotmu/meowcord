"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SoundboardFavoriteOrder1791448273615 = void 0;
class SoundboardFavoriteOrder1791448273615 {
    name = "SoundboardFavoriteOrder1791448273615";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "user_settings_protos"
            SET "frecencySettings" = jsonb_set("frecencySettings"::jsonb, '{favoriteSoundboardSounds,orderedSoundIds}', "frecencySettings"::jsonb #> '{favoriteSoundboardSounds,soundIds}')::text
            WHERE "frecencySettings" IS NOT NULL
                AND jsonb_typeof("frecencySettings"::jsonb #> '{favoriteSoundboardSounds,soundIds}') = 'array'
                AND jsonb_array_length("frecencySettings"::jsonb #> '{favoriteSoundboardSounds,soundIds}') > 0
                AND COALESCE(jsonb_array_length("frecencySettings"::jsonb #> '{favoriteSoundboardSounds,orderedSoundIds}'), 0) = 0`);
    }
    async down() { }
}
exports.SoundboardFavoriteOrder1791448273615 = SoundboardFavoriteOrder1791448273615;
//# sourceMappingURL=1791448273615-SoundboardFavoriteOrder.js.map