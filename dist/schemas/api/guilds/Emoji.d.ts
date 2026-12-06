import { Snowflake } from "../../Identifiers";
import { PartialUser } from "../users";
export type EmojisResponse = EmojiResponse[];
export type ApplicationsEmojisResponse = {
    items: EmojiResponse[];
};
export interface EmojiResponse {
    id: Snowflake | null;
    name: string | null;
    roles?: Snowflake[];
    user?: PartialUser;
    require_colons?: boolean;
    managed?: boolean;
    animated?: boolean;
    available?: boolean;
}
//# sourceMappingURL=Emoji.d.ts.map