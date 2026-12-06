"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnsiBackground = exports.AnsiForeground = exports.AnsiFormat = exports.ANSI_SEQUENCE_PATTERN = exports.ANSI_RESET = exports.ANSI_ESC = exports.ColorUtils = exports.RgbValue = void 0;
exports.ansiSequence = ansiSequence;
exports.styleAnsiText = styleAnsiText;
exports.foregroundAnsiText = foregroundAnsiText;
exports.truecolorAnsiText = truecolorAnsiText;
exports.stripAnsiSequences = stripAnsiSequences;
exports.containsAnsiSequences = containsAnsiSequences;
exports.wrapAnsiCodeBlock = wrapAnsiCodeBlock;
class RgbValue {
    r;
    g;
    b;
    constructor(r, g, b) {
        this.r = r;
        this.g = g;
        this.b = b;
    }
    asHex(withSigil = true) {
        return `${withSigil ? "#" : ""}${this.r.toString(16).toUpperCase()}${this.g.toString(16).toUpperCase()}${this.b.toString(16).toUpperCase()}`;
    }
    asAnsiEscapeSequence() {
        return `\x1b[38;2;${this.r};${this.g};${this.b}m`;
    }
}
exports.RgbValue = RgbValue;
class ColorUtils {
    static cnv8To24(val) {
        return new RgbValue((val >> 5) * 32, ((val & 28) >> 2) * 32, (val & 3) * 64);
    }
}
exports.ColorUtils = ColorUtils;
exports.ANSI_ESC = "\x1b";
exports.ANSI_RESET = "\x1b[0m";
exports.ANSI_SEQUENCE_PATTERN = new RegExp(`${exports.ANSI_ESC}\\[[0-9;]*m`, "g");
var AnsiFormat;
(function (AnsiFormat) {
    AnsiFormat[AnsiFormat["Normal"] = 0] = "Normal";
    AnsiFormat[AnsiFormat["Bold"] = 1] = "Bold";
    AnsiFormat[AnsiFormat["Underline"] = 4] = "Underline";
})(AnsiFormat || (exports.AnsiFormat = AnsiFormat = {}));
var AnsiForeground;
(function (AnsiForeground) {
    AnsiForeground[AnsiForeground["Gray"] = 30] = "Gray";
    AnsiForeground[AnsiForeground["Red"] = 31] = "Red";
    AnsiForeground[AnsiForeground["Green"] = 32] = "Green";
    AnsiForeground[AnsiForeground["Yellow"] = 33] = "Yellow";
    AnsiForeground[AnsiForeground["Blue"] = 34] = "Blue";
    AnsiForeground[AnsiForeground["Pink"] = 35] = "Pink";
    AnsiForeground[AnsiForeground["Cyan"] = 36] = "Cyan";
    AnsiForeground[AnsiForeground["White"] = 37] = "White";
})(AnsiForeground || (exports.AnsiForeground = AnsiForeground = {}));
var AnsiBackground;
(function (AnsiBackground) {
    AnsiBackground[AnsiBackground["FireflyDarkBlue"] = 40] = "FireflyDarkBlue";
    AnsiBackground[AnsiBackground["Orange"] = 41] = "Orange";
    AnsiBackground[AnsiBackground["MarbleBlue"] = 42] = "MarbleBlue";
    AnsiBackground[AnsiBackground["GreyishTurquoise"] = 43] = "GreyishTurquoise";
    AnsiBackground[AnsiBackground["Gray"] = 44] = "Gray";
    AnsiBackground[AnsiBackground["Indigo"] = 45] = "Indigo";
    AnsiBackground[AnsiBackground["LightGray"] = 46] = "LightGray";
    AnsiBackground[AnsiBackground["White"] = 47] = "White";
})(AnsiBackground || (exports.AnsiBackground = AnsiBackground = {}));
function clampChannel(value) {
    if (!Number.isFinite(value))
        return 0;
    return Math.min(255, Math.max(0, Math.floor(value)));
}
function styleCodes(style) {
    const codes = [];
    const formats = style.format === undefined ? [] : Array.isArray(style.format) ? style.format : [style.format];
    for (const format of formats)
        codes.push(format);
    if (style.foreground !== undefined)
        codes.push(style.foreground);
    if (style.background !== undefined)
        codes.push(style.background);
    if (style.foregroundRgb !== undefined) {
        const [r, g, b] = style.foregroundRgb;
        codes.push(38, 2, clampChannel(r), clampChannel(g), clampChannel(b));
    }
    if (style.backgroundRgb !== undefined) {
        const [r, g, b] = style.backgroundRgb;
        codes.push(48, 2, clampChannel(r), clampChannel(g), clampChannel(b));
    }
    return codes;
}
function ansiSequence(codes) {
    return `${exports.ANSI_ESC}[${codes.join(";")}m`;
}
function styleAnsiText(text, style) {
    const codes = styleCodes(style);
    if (codes.length === 0)
        return text;
    return `${ansiSequence(codes)}${text}${exports.ANSI_RESET}`;
}
function foregroundAnsiText(text, foreground, format) {
    return styleAnsiText(text, format === undefined ? { foreground } : { foreground, format });
}
function truecolorAnsiText(text, r, g, b, format) {
    const style = { foregroundRgb: [r, g, b] };
    if (format !== undefined)
        style.format = format;
    return styleAnsiText(text, style);
}
function stripAnsiSequences(text) {
    return text.replace(exports.ANSI_SEQUENCE_PATTERN, "");
}
function containsAnsiSequences(text) {
    exports.ANSI_SEQUENCE_PATTERN.lastIndex = 0;
    return exports.ANSI_SEQUENCE_PATTERN.test(text);
}
function wrapAnsiCodeBlock(body) {
    return `\`\`\`ansi\n${body}\n\`\`\``;
}
//# sourceMappingURL=ColorUtils.js.map