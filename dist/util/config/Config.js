"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigValue = void 0;
const types_1 = require("./types");
class ConfigValue {
    admin = new types_1.EndpointConfiguration();
    gateway = new types_1.EndpointConfiguration();
    cdn = new types_1.CdnConfiguration();
    client = new types_1.ClientConfiguration();
    api = new types_1.ApiConfiguration();
    general = new types_1.GeneralConfiguration();
    limits = new types_1.LimitsConfiguration();
    security = new types_1.SecurityConfiguration();
    login = new types_1.LoginConfiguration();
    register = new types_1.RegisterConfiguration();
    regions = new types_1.RegionConfiguration();
    guild = new types_1.GuildConfiguration();
    gif = new types_1.GifConfiguration();
    rabbitmq = new types_1.RabbitMQConfiguration();
    templates = new types_1.TemplateConfiguration();
    defaults = new types_1.DefaultsConfiguration();
    externalRequests = new types_1.ExternalRequestConfiguration();
    external = new types_1.ExternalTokensConfiguration();
    email = new types_1.EmailConfiguration();
    passwordReset = new types_1.PasswordResetConfiguration();
    user = new types_1.UserConfiguration();
    offload = new types_1.OffloadConfiguration();
    components = new types_1.ComponentConfiguration();
    embeds = new types_1.EmbedConfiguration();
    integrations = new types_1.IntegrationConfiguration();
    automod = new types_1.AutomodConfiguration();
    federation = new types_1.FederationConfiguration();
    defaultsRevision = 0;
}
exports.ConfigValue = ConfigValue;
//# sourceMappingURL=Config.js.map