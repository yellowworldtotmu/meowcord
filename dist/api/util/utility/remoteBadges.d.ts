import { User } from "@spacebar/database";
import { RemoteBadge, WireBadge } from "@spacebar/util";
export declare const PRIDE_FLAGS: ReadonlySet<string>;
type BadgeSource = Pick<User, "id" | "badge_ids" | "pride_badges" | "federated_instance">;
export declare function localProfileBadges(user: BadgeSource): Promise<{
    id: string;
    description: string;
    icon: string;
    link?: string;
}[]>;
export declare function homeBadges(user_id: string): Promise<WireBadge[]>;
export declare function cleanRemoteBadges(instance: string, raw: unknown): Promise<RemoteBadge[]>;
export declare function storeRemoteBadges(local_id: string, instance: string, raw: unknown): Promise<void>;
export interface RemoteBadgeView {
    id: string;
    kind: RemoteBadge["kind"];
    description: string;
    label: string | null;
    icon_url: string | null;
}
export declare function remoteBadgeView(instance: string, stored: unknown): RemoteBadgeView[];
export {};
//# sourceMappingURL=remoteBadges.d.ts.map