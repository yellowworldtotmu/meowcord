import { Permissions } from "@spacebar/util";
import type { ChannelPermissionOverwrite } from "@spacebar/schemas";
type OverwriteInput = Pick<ChannelPermissionOverwrite, "id" | "allow" | "deny">;
export declare function changedOverwriteBits(before?: OverwriteInput[], after?: OverwriteInput[]): bigint;
export declare function assertOverwriteChanges(permission: Permissions, before: OverwriteInput[] | undefined, after: OverwriteInput[], requireManageRoles: boolean): void;
export {};
//# sourceMappingURL=channelOverwrites.d.ts.map