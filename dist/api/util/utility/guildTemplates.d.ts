import { Template } from "@spacebar/database";
export declare function guildTemplateCode(input: string): string;
/**
 * Finds a template by code or link: this instance's own first, then (when allowed) discord's, so discord.new links work as they are.
 * `discord:<code>` always asks discord, and `external:<json>` is a raw template when raws are allowed.
 */
export declare function resolveGuildTemplate(input: string): Promise<Template>;
export declare function applyTemplateSettings(guildId: string, source: Template["serialized_source_guild"]): Promise<void>;
//# sourceMappingURL=guildTemplates.d.ts.map