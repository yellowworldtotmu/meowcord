import { BaseClassWithoutId } from "./BaseClass";
import { Channel } from "./Channel";
import { Member } from "./Member";
export interface ThreadMemberMuteConfig {
    end_time?: Date;
    selected_time_window?: number;
}
export declare enum ThreadMemberFlags {
    NONE = 0,
    HAS_INTERACTED = 1,
    ALL_MESSAGES = 2,
    ONLY_MENTIONS = 4,
    NO_MESSAGES = 8
}
export type PublicThreadMember = ReturnType<ThreadMember["toJSON"]>;
export declare class ThreadMember extends BaseClassWithoutId {
    index: string;
    id: string;
    channel: Channel;
    member_idx: string;
    member: Member;
    user_id: string;
    join_timestamp: Date;
    muted: boolean;
    mute_config?: ThreadMemberMuteConfig;
    flags: ThreadMemberFlags;
    toJSON(): {
        id: string;
        user_id: string;
        join_timestamp: string;
        flags: ThreadMemberFlags;
        muted: boolean;
        mute_config: ThreadMemberMuteConfig | null;
        member?: import("../../schemas").PublicMember | undefined;
    };
    static IsInThreadOrFail(user_id: string, thread_id: string): Promise<boolean>;
    static join(thread: Channel, user_id: string, flags?: number): Promise<{
        member: ThreadMember;
        added: boolean;
    }>;
    static leave(thread: Channel, user_id: string): Promise<boolean>;
}
//# sourceMappingURL=ThreadMember.d.ts.map