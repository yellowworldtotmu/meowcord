"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodRuleActionType = exports.AutomodKeywordPresetType = exports.AutomodRuleTriggerType = exports.AutomodRuleEventType = exports.AutomodCustomWordsRule = exports.AutomodCommonlyFlaggedWordsRule = exports.AutomodSuspectedSpamRule = exports.AutomodMentionSpamRule = void 0;
class AutomodMentionSpamRule {
    mention_total_limit;
    mention_raid_protection_enabled;
}
exports.AutomodMentionSpamRule = AutomodMentionSpamRule;
class AutomodSuspectedSpamRule {
}
exports.AutomodSuspectedSpamRule = AutomodSuspectedSpamRule;
class AutomodCommonlyFlaggedWordsRule {
    allow_list;
    presets;
}
exports.AutomodCommonlyFlaggedWordsRule = AutomodCommonlyFlaggedWordsRule;
class AutomodCustomWordsRule {
    allow_list;
    keyword_filter;
    regex_patterns;
}
exports.AutomodCustomWordsRule = AutomodCustomWordsRule;
var AutomodRuleEventType;
(function (AutomodRuleEventType) {
    AutomodRuleEventType[AutomodRuleEventType["MESSAGE_SEND"] = 1] = "MESSAGE_SEND";
    AutomodRuleEventType[AutomodRuleEventType["GUILD_MEMBER_EVENT"] = 2] = "GUILD_MEMBER_EVENT";
})(AutomodRuleEventType || (exports.AutomodRuleEventType = AutomodRuleEventType = {}));
var AutomodRuleTriggerType;
(function (AutomodRuleTriggerType) {
    AutomodRuleTriggerType[AutomodRuleTriggerType["KEYWORD"] = 1] = "KEYWORD";
    AutomodRuleTriggerType[AutomodRuleTriggerType["HARMFUL_LINK"] = 2] = "HARMFUL_LINK";
    AutomodRuleTriggerType[AutomodRuleTriggerType["SPAM"] = 3] = "SPAM";
    AutomodRuleTriggerType[AutomodRuleTriggerType["KEYWORD_PRESET"] = 4] = "KEYWORD_PRESET";
    AutomodRuleTriggerType[AutomodRuleTriggerType["MENTION_SPAM"] = 5] = "MENTION_SPAM";
    AutomodRuleTriggerType[AutomodRuleTriggerType["USER_PROFILE"] = 6] = "USER_PROFILE";
    AutomodRuleTriggerType[AutomodRuleTriggerType["GUILD_POLICY"] = 7] = "GUILD_POLICY";
})(AutomodRuleTriggerType || (exports.AutomodRuleTriggerType = AutomodRuleTriggerType = {}));
var AutomodKeywordPresetType;
(function (AutomodKeywordPresetType) {
    AutomodKeywordPresetType[AutomodKeywordPresetType["PROFANITY"] = 1] = "PROFANITY";
    AutomodKeywordPresetType[AutomodKeywordPresetType["SEXUAL_CONTENT"] = 2] = "SEXUAL_CONTENT";
    AutomodKeywordPresetType[AutomodKeywordPresetType["SLURS"] = 3] = "SLURS";
})(AutomodKeywordPresetType || (exports.AutomodKeywordPresetType = AutomodKeywordPresetType = {}));
var AutomodRuleActionType;
(function (AutomodRuleActionType) {
    AutomodRuleActionType[AutomodRuleActionType["BLOCK_MESSAGE"] = 1] = "BLOCK_MESSAGE";
    AutomodRuleActionType[AutomodRuleActionType["SEND_ALERT_MESSAGE"] = 2] = "SEND_ALERT_MESSAGE";
    AutomodRuleActionType[AutomodRuleActionType["TIMEOUT_USER"] = 3] = "TIMEOUT_USER";
    AutomodRuleActionType[AutomodRuleActionType["QUARANTINE_USER"] = 4] = "QUARANTINE_USER";
})(AutomodRuleActionType || (exports.AutomodRuleActionType = AutomodRuleActionType = {}));
//# sourceMappingURL=Automod.js.map