import { Role } from "@spacebar/database";
type RoleAuthority = {
    guildId: string;
    owner: boolean;
    highest: number;
    permissions: bigint;
};
export declare function getRoleAuthority(actorId: string, guildId: string): Promise<RoleAuthority>;
export declare function assertRolePosition(authority: RoleAuthority, position: number, creating?: boolean): void;
export declare function assertRoleEditable(authority: RoleAuthority, role: Role, allowEveryone?: boolean, allowManaged?: boolean): void;
export declare function authorizeRolePermissions(authority: RoleAuthority, requested: string, previous?: string): string;
export declare function authorizeRolePositions(actorId: string, guildId: string, updates: {
    id: string;
    position: number;
}[]): Promise<void>;
export {};
//# sourceMappingURL=roleAuthorization.d.ts.map