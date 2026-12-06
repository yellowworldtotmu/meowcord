"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YoutubeEmbedConfiguration = exports.EmbedConfiguration = void 0;
class EmbedConfiguration {
    defaultUserAgent = null;
    youtube = new YoutubeEmbedConfiguration();
}
exports.EmbedConfiguration = EmbedConfiguration;
class YoutubeEmbedConfiguration {
    useCurlUserAgent = false;
    userAgent = null;
    cookie = null;
}
exports.YoutubeEmbedConfiguration = YoutubeEmbedConfiguration;
//# sourceMappingURL=EmbedConfiguration.js.map