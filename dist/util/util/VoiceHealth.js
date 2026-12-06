"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceHealth = void 0;
let provider = null;
exports.VoiceHealth = {
    register(fn) {
        provider = fn;
    },
    async snapshot() {
        return provider ? provider() : null;
    },
};
//# sourceMappingURL=VoiceHealth.js.map