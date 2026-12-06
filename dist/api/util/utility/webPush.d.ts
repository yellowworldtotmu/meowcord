export interface WebPushSubscription {
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
}
export declare function vapidPublicKey(): string | null;
export declare function encryptWebPushPayload(payload: Buffer, keys: WebPushSubscription["keys"]): Buffer<ArrayBuffer>;
export declare function sendWebPush(subscription: WebPushSubscription, payload: object, opts?: {
    ttl?: number;
    topic?: string;
    urgency?: "very-low" | "low" | "normal" | "high";
}): Promise<{
    status: number;
    gone: boolean;
    skipped: boolean;
} | {
    skipped?: undefined;
    status: number;
    gone: boolean;
}>;
//# sourceMappingURL=webPush.d.ts.map