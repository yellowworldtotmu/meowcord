import { Request, Response } from "express";
import { Webhook } from "@spacebar/database";
import { WebhookExecuteSchema, WebhookMessageEditSchema, WebhookResponse, WebhookUpdateSchema } from "@spacebar/schemas";
export declare const webhookToJSON: (webhook: Webhook, opts?: {
    withToken?: boolean;
    withUser?: boolean;
}) => WebhookResponse;
export declare function applyWebhookUpdate(webhook: Webhook, body: WebhookUpdateSchema, allowChannel: boolean): Promise<void>;
export declare function applyWebhookComponents(webhook: Webhook, body: WebhookExecuteSchema | WebhookMessageEditSchema, withComponents: boolean): void;
export declare function assertWebhookOwnerActive(webhook: Webhook): Promise<void>;
export declare const executeWebhook: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=Webhook.d.ts.map