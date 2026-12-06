import { EntityManager } from "typeorm";
import { UserSettingsUpdateSchema } from "@spacebar/schemas";
export declare function updateUserPreferenceSettings(user_id: string, body: UserSettingsUpdateSchema, alsoInTransaction?: (manager: EntityManager) => Promise<unknown>): Promise<never>;
//# sourceMappingURL=UserPreferenceSettings.d.ts.map