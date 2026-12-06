import { BaseClass } from "./BaseClass";
import { User } from "./User";
export declare class SecurityKey extends BaseClass {
    user_id: string;
    user: User;
    key_id: string;
    public_key: string;
    counter: number;
    name: string;
    static authenticatorTypes(user_id: string): Promise<number[]>;
}
//# sourceMappingURL=SecurityKey.d.ts.map