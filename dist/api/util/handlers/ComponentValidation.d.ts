type Component = Record<string, any>;
type ValidationError = {
    code: string;
    message: string;
};
export declare const COMPONENTS_V2 = 32768;
export declare function componentMessageErrors(message: {
    flags?: number;
    content?: unknown;
    embeds?: unknown;
    embed?: unknown;
    poll?: unknown;
    sticker_ids?: unknown;
}, previousFlags?: number): Record<string, ValidationError>;
export declare function messageComponentErrors(components: unknown, flags: number): Record<string, ValidationError>;
export declare function findMessageComponent(components: unknown, customId: unknown, type: unknown): Component | undefined;
export declare function messageComponentText(components: unknown): string;
export {};
//# sourceMappingURL=ComponentValidation.d.ts.map