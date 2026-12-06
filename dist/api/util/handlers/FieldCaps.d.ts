type ValidationError = {
    code: string;
    message: string;
};
type ValidationErrors = Record<string, ValidationError>;
export declare const PAYLOAD_JSON_MAX_LENGTH: number;
export declare const FILENAME_MAX_LENGTH = 1024;
export declare const SEARCH_CONTENT_MAX_LENGTH = 1024;
export declare const SEARCH_VALUE_MAX_LENGTH = 256;
export declare const SEARCH_VALUES_MAX_ITEMS = 100;
export declare const SEARCH_CHANNELS_MAX_ITEMS = 1000;
export declare const SEARCH_TAB_NAME_MAX_LENGTH = 64;
export declare const ID_MAX_LENGTH = 64;
export declare function embedCharacterCount(embeds: unknown): number;
export declare function readPayloadJson(body: unknown, files?: {
    originalname?: string;
}[]): {
    body: unknown;
    errors?: ValidationErrors;
};
export declare function messageSearchErrors(query: Record<string, unknown>): ValidationErrors;
export declare function searchTabErrors(tabs: unknown): ValidationErrors;
export declare function interactionRequestErrors(body: unknown): ValidationErrors;
export declare function modalComponentErrors(components: unknown): ValidationErrors;
export declare function commandLocalizationErrors(command: unknown, path?: string): ValidationErrors;
export declare function scheduledMessageErrors(payload: unknown): ValidationErrors;
export declare function clampEmbedText<T>(embeds: T[] | undefined): T[] | undefined;
export {};
//# sourceMappingURL=FieldCaps.d.ts.map