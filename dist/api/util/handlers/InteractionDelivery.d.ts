import { PendingInteraction } from "@spacebar/util";
export declare const INTERACTION_RESPONSE_WINDOW_MS = 3000;
export declare function deliverOverHttp(applicationId: string, url: string, interaction: PendingInteraction, payload: unknown, deadline: number): Promise<void>;
//# sourceMappingURL=InteractionDelivery.d.ts.map