"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageLimits = void 0;
class MessageLimits {
    maxCharacters = 4000;
    maxTTSCharacters = 160;
    maxReactions = 2048;
    maxAttachments = 15;
    maxAttachmentSize = 1024 * 1024 * 1024;
    maxBulkDelete = 100;
    maxEmbedDownloadSize = 1024 * 1024 * 5;
    maxPreloadCount = 100;
    maxEmbeds = 10;
    maxEmbedCharacters = 6000;
}
exports.MessageLimits = MessageLimits;
//# sourceMappingURL=MessageLimits.js.map