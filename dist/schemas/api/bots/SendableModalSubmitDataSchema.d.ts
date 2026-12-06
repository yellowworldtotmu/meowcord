import { UploadAttachmentRequestSchema } from "@spacebar/schemas";
import { Snowflake } from "../../Identifiers";
export interface SendableModalSubmitDataSchema {
    id: Snowflake;
    custom_id: string;
    attachments?: UploadAttachmentRequestSchema[];
}
//# sourceMappingURL=SendableModalSubmitDataSchema.d.ts.map