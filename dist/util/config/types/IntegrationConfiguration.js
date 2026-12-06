"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenericGifIntegrationConfiguration = exports.GifIntegrationConfiguration = exports.IntegrationConfiguration = void 0;
class IntegrationConfiguration {
    gifs = new GifIntegrationConfiguration();
}
exports.IntegrationConfiguration = IntegrationConfiguration;
class GifIntegrationConfiguration {
    enabled = true;
    defaultProvider = "klipy";
    klipy = Object.assign(new GenericGifIntegrationConfiguration(), { enabled: true });
    tenor = Object.assign(new GenericGifIntegrationConfiguration(), { enabled: true, apiKey: "3Z0688EVWYKH" });
}
exports.GifIntegrationConfiguration = GifIntegrationConfiguration;
class GenericGifIntegrationConfiguration {
    enabled = false;
    apiKey;
    apiKeyPath;
}
exports.GenericGifIntegrationConfiguration = GenericGifIntegrationConfiguration;
//# sourceMappingURL=IntegrationConfiguration.js.map