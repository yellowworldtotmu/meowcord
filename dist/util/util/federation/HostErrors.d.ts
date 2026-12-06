import { ApiError } from "../ApiError";
import { FederationRequestError } from "./Protocol";
export declare const describeHostFailure: (instance: string, error: unknown) => FederationRequestError;
export declare const describeHostAnswer: (instance: string, status: number, body: unknown, own: string | null) => ApiError | FederationRequestError;
//# sourceMappingURL=HostErrors.d.ts.map