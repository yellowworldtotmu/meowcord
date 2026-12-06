"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsoleUtils = void 0;
class ConsoleUtils {
    static ColorSequence(rgb) {
        return rgb.asAnsiEscapeSequence();
    }
    static SetConsoleColor(rgb) {
        console.log(rgb.asAnsiEscapeSequence());
    }
    static ColoredString(text, rgb) {
        return rgb.asAnsiEscapeSequence() + text + "\x1b[0m";
    }
}
exports.ConsoleUtils = ConsoleUtils;
//# sourceMappingURL=ConsoleUtils.js.map