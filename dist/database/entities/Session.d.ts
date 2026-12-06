import { ClientStatus, PrivateStatus } from "@spacebar/schemas";
import { Activity, GatewaySession } from "../../util/interfaces";
import { User } from "./User";
import { BaseClassWithoutId } from "./BaseClass";
export declare class Session extends BaseClassWithoutId {
    session_id: string;
    user_id: string;
    user: User;
    activities: Activity[];
    client_info: {
        platform?: string;
        browser?: string;
        os?: string;
        version?: number;
        location?: string;
    };
    client_status: ClientStatus;
    status: PrivateStatus;
    is_admin_session: boolean;
    created_at: Date;
    last_seen?: Date;
    last_seen_ip?: string;
    last_seen_location?: string;
    last_seen_location_info?: ExtendedLocationInfo;
    session_nickname?: string;
    getPublicStatus(): "dnd" | "idle" | "offline" | "online";
    getDiscordDeviceInfo(): {
        id_hash: string;
        approx_last_used_time: string;
        client_info: {
            os: string | undefined;
            platform: string | undefined;
            location: string | undefined;
        };
    };
    getExtendedDeviceInfo(): {
        id: string;
        id_hash: string;
        status: PrivateStatus;
        activities: Activity[];
        client_status: ClientStatus;
        approx_last_used_time: string;
        client_info: {
            platform?: string;
            browser?: string;
            os?: string;
            version?: number;
            location: string | undefined;
        };
        last_seen: Date | undefined;
        last_seen_ip: string | undefined;
        last_seen_location: string | undefined;
        last_seen_location_info: ExtendedLocationInfo | undefined;
    };
    toPrivateGatewayDeviceInfo(): GatewaySession;
    updateIpInfo(): Promise<void>;
}
export interface ExtendedLocationInfo {
    is_eu: boolean;
    city: string;
    region: string;
    region_code: string;
    country_name: string;
    country_code: string;
    continent_name: string;
    continent_code: string;
    latitude: number;
    longitude: number;
    postal: string;
    calling_code: string;
    flag: string;
    emoji_flag: string;
    emoji_unicode: string;
}
export declare const PrivateSessionProjection: (keyof Session)[];
//# sourceMappingURL=Session.d.ts.map