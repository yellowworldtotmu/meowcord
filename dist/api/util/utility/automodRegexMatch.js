"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchRegexPatterns = matchRegexPatterns;
function matchRegexPatterns(content, patterns) {
    const matches = [];
    for (const pattern of patterns) {
        let regex;
        try {
            regex = new RegExp(pattern, "iu");
        }
        catch {
            continue;
        }
        const found = content.match(regex);
        if (found?.[0])
            matches.push({ pattern, match: found[0] });
    }
    return matches;
}
//# sourceMappingURL=automodRegexMatch.js.map