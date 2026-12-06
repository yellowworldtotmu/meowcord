import { User } from "@spacebar/database";
export declare const requiredAction: (user: Pick<User, "bot" | "verified">) => "REQUIRE_VERIFIED_EMAIL" | null;
export declare function emitRequiredAction(user_id: string): Promise<void>;
//# sourceMappingURL=RequiredAction.d.ts.map