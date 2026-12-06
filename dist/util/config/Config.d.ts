import { ApiConfiguration, AutomodConfiguration, CdnConfiguration, ClientConfiguration, ComponentConfiguration, DefaultsConfiguration, EmailConfiguration, EmbedConfiguration, EndpointConfiguration, ExternalTokensConfiguration, ExternalRequestConfiguration, FederationConfiguration, GeneralConfiguration, GifConfiguration, GuildConfiguration, IntegrationConfiguration, LimitsConfiguration, LoginConfiguration, OffloadConfiguration, PasswordResetConfiguration, RabbitMQConfiguration, RegionConfiguration, RegisterConfiguration, SecurityConfiguration, TemplateConfiguration, UserConfiguration } from "./types";
export declare class ConfigValue {
    admin: EndpointConfiguration;
    gateway: EndpointConfiguration;
    cdn: CdnConfiguration;
    client: ClientConfiguration;
    api: ApiConfiguration;
    general: GeneralConfiguration;
    limits: LimitsConfiguration;
    security: SecurityConfiguration;
    login: LoginConfiguration;
    register: RegisterConfiguration;
    regions: RegionConfiguration;
    guild: GuildConfiguration;
    gif: GifConfiguration;
    rabbitmq: RabbitMQConfiguration;
    templates: TemplateConfiguration;
    defaults: DefaultsConfiguration;
    externalRequests: ExternalRequestConfiguration;
    external: ExternalTokensConfiguration;
    email: EmailConfiguration;
    passwordReset: PasswordResetConfiguration;
    user: UserConfiguration;
    offload: OffloadConfiguration;
    components: ComponentConfiguration;
    embeds: EmbedConfiguration;
    integrations: IntegrationConfiguration;
    automod: AutomodConfiguration;
    federation: FederationConfiguration;
    defaultsRevision: number;
}
//# sourceMappingURL=Config.d.ts.map