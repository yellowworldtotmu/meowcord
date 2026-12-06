import { Channel, User } from "../../database/entities";
import { PublicUser } from "@spacebar/schemas";
export declare class DmChannelDTO {
    e2ee_enabled_at: string | null;
    flags: number;
    icon: string | null;
    id: string;
    last_message_id: string | null;
    name: string | null;
    origin_channel_id: string | null;
    owner_id?: string;
    recipients: PublicUser[];
    type: number;
    static from(channel: Channel, excluded_recipients?: string[], origin_channel_id?: string, knownUsers?: Map<string, User>): Promise<DmChannelDTO>;
    static users(ids: string[]): Promise<User[]>;
    excludedRecipients(excluded_recipients: string[]): DmChannelDTO;
}
//# sourceMappingURL=DmChannelDTO.d.ts.map