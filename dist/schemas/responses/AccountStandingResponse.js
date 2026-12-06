"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildMemberType = exports.AppealStatusValue = exports.ClassificationActionType = exports.AppealIngestionType = exports.ClassificationType = exports.AppealEligibility = exports.AccountStandingState = void 0;
var AccountStandingState;
(function (AccountStandingState) {
    AccountStandingState[AccountStandingState["ALL_GOOD"] = 100] = "ALL_GOOD";
    AccountStandingState[AccountStandingState["LIMITED"] = 200] = "LIMITED";
    AccountStandingState[AccountStandingState["VERY_LIMITED"] = 300] = "VERY_LIMITED";
    AccountStandingState[AccountStandingState["AT_RISK"] = 400] = "AT_RISK";
    AccountStandingState[AccountStandingState["SUSPENDED"] = 500] = "SUSPENDED";
})(AccountStandingState || (exports.AccountStandingState = AccountStandingState = {}));
var AppealEligibility;
(function (AppealEligibility) {
    AppealEligibility[AppealEligibility["DSA_ELIGIBLE"] = 1] = "DSA_ELIGIBLE";
    AppealEligibility[AppealEligibility["IN_APP_ELIGIBLE"] = 2] = "IN_APP_ELIGIBLE";
    AppealEligibility[AppealEligibility["AGE_VERIFY_ELIGIBLE"] = 3] = "AGE_VERIFY_ELIGIBLE";
})(AppealEligibility || (exports.AppealEligibility = AppealEligibility = {}));
var ClassificationType;
(function (ClassificationType) {
    ClassificationType[ClassificationType["UNKNOWN"] = 1] = "UNKNOWN";
    ClassificationType[ClassificationType["UNSOLICITED_PORNOGRAPHY"] = 100] = "UNSOLICITED_PORNOGRAPHY";
    ClassificationType[ClassificationType["NONCONSENSUAL_PORNOGRAPHY"] = 200] = "NONCONSENSUAL_PORNOGRAPHY";
    ClassificationType[ClassificationType["GLORIFYING_VIOLENCE"] = 210] = "GLORIFYING_VIOLENCE";
    ClassificationType[ClassificationType["HATE_SPEECH"] = 220] = "HATE_SPEECH";
    ClassificationType[ClassificationType["CRACKED_ACCOUNTS"] = 230] = "CRACKED_ACCOUNTS";
    ClassificationType[ClassificationType["ILLICIT_GOODS"] = 240] = "ILLICIT_GOODS";
    ClassificationType[ClassificationType["SOCIAL_ENGINEERING"] = 250] = "SOCIAL_ENGINEERING";
    ClassificationType[ClassificationType["CHILD_SAFETY"] = 280] = "CHILD_SAFETY";
    ClassificationType[ClassificationType["HARRASMENT_AND_BULLYING"] = 290] = "HARRASMENT_AND_BULLYING";
    ClassificationType[ClassificationType["HARRASMENT_AND_BULLYING_2"] = 310] = "HARRASMENT_AND_BULLYING_2";
    ClassificationType[ClassificationType["HATEFUL_CONDUCT"] = 320] = "HATEFUL_CONDUCT";
    ClassificationType[ClassificationType["HARRASMENT_AND_BULLYING_3"] = 390] = "HARRASMENT_AND_BULLYING_3";
    ClassificationType[ClassificationType["CHILD_SAFETY_2"] = 600] = "CHILD_SAFETY_2";
    ClassificationType[ClassificationType["CHILD_SAFETY_3"] = 650] = "CHILD_SAFETY_3";
    ClassificationType[ClassificationType["IMPERSONATION"] = 711] = "IMPERSONATION";
    ClassificationType[ClassificationType["BAN_EVASION"] = 720] = "BAN_EVASION";
    ClassificationType[ClassificationType["MALICIOUS_CONDUCT"] = 3010] = "MALICIOUS_CONDUCT";
    ClassificationType[ClassificationType["SPAM"] = 3030] = "SPAM";
    ClassificationType[ClassificationType["NONCONSENSUAL_ADULT_CONTENT"] = 4000] = "NONCONSENSUAL_ADULT_CONTENT";
    ClassificationType[ClassificationType["FRAUD"] = 4010] = "FRAUD";
    ClassificationType[ClassificationType["DOXXING_GUILD_OWNER"] = 4130] = "DOXXING_GUILD_OWNER";
    ClassificationType[ClassificationType["COPYRIGHT_INFRINGEMENT_GUILD_OWNER"] = 4140] = "COPYRIGHT_INFRINGEMENT_GUILD_OWNER";
    ClassificationType[ClassificationType["CHILD_SAFETY_4"] = 5010] = "CHILD_SAFETY_4";
    ClassificationType[ClassificationType["CHILD_SELF_ENDANGERMENT"] = 5090] = "CHILD_SELF_ENDANGERMENT";
    ClassificationType[ClassificationType["DOXXING_GUILD_MEMBER"] = 5305] = "DOXXING_GUILD_MEMBER";
    ClassificationType[ClassificationType["UNDERAGE"] = 5411] = "UNDERAGE";
    ClassificationType[ClassificationType["COPYRIGHT_INFRINGEMENT_GUILD_MEMBER"] = 5440] = "COPYRIGHT_INFRINGEMENT_GUILD_MEMBER";
    ClassificationType[ClassificationType["COPYRIGHT_INFRINGEMENT_3"] = 5485] = "COPYRIGHT_INFRINGEMENT_3";
})(ClassificationType || (exports.ClassificationType = ClassificationType = {}));
var AppealIngestionType;
(function (AppealIngestionType) {
    AppealIngestionType[AppealIngestionType["WEBFORM"] = 0] = "WEBFORM";
    AppealIngestionType[AppealIngestionType["AGE_VERIFY"] = 1] = "AGE_VERIFY";
    AppealIngestionType[AppealIngestionType["IN_APP"] = 2] = "IN_APP";
})(AppealIngestionType || (exports.AppealIngestionType = AppealIngestionType = {}));
var ClassificationActionType;
(function (ClassificationActionType) {
    ClassificationActionType[ClassificationActionType["BAN"] = 0] = "BAN";
    ClassificationActionType[ClassificationActionType["TEMP_BAN"] = 1] = "TEMP_BAN";
    ClassificationActionType[ClassificationActionType["GLOBAL_QUARANTINE"] = 2] = "GLOBAL_QUARANTINE";
    ClassificationActionType[ClassificationActionType["REQUIRE_VERIFICATION"] = 3] = "REQUIRE_VERIFICATION";
    ClassificationActionType[ClassificationActionType["USER_WARNING"] = 4] = "USER_WARNING";
    ClassificationActionType[ClassificationActionType["USER_SPAMMER"] = 5] = "USER_SPAMMER";
    ClassificationActionType[ClassificationActionType["CHANNEL_SPAM"] = 6] = "CHANNEL_SPAM";
    ClassificationActionType[ClassificationActionType["MESSAGE_SPAM"] = 7] = "MESSAGE_SPAM";
    ClassificationActionType[ClassificationActionType["DISABLE_SUSPICIOUS_ACTIVITY"] = 8] = "DISABLE_SUSPICIOUS_ACTIVITY";
    ClassificationActionType[ClassificationActionType["LIMITED_ACCESS"] = 9] = "LIMITED_ACCESS";
    ClassificationActionType[ClassificationActionType["CHANNEL_SCHEDULE_DELETE"] = 10] = "CHANNEL_SCHEDULE_DELETE";
    ClassificationActionType[ClassificationActionType["MESSAGE_CONTENT_REMOVAL"] = 11] = "MESSAGE_CONTENT_REMOVAL";
    ClassificationActionType[ClassificationActionType["GUILD_DISABLE_INVITE"] = 12] = "GUILD_DISABLE_INVITE";
    ClassificationActionType[ClassificationActionType["USER_CONTENT_REMOVAL"] = 13] = "USER_CONTENT_REMOVAL";
    ClassificationActionType[ClassificationActionType["USER_USERNAME_MANGLED"] = 14] = "USER_USERNAME_MANGLED";
    ClassificationActionType[ClassificationActionType["GUILD_LIMITED_ACCESS"] = 15] = "GUILD_LIMITED_ACCESS";
    ClassificationActionType[ClassificationActionType["USER_MESSAGE_REMOVAL"] = 16] = "USER_MESSAGE_REMOVAL";
    ClassificationActionType[ClassificationActionType["GUILD_DELETE"] = 20] = "GUILD_DELETE";
    ClassificationActionType[ClassificationActionType["USER_PROFILE_MANGLED"] = 22] = "USER_PROFILE_MANGLED";
})(ClassificationActionType || (exports.ClassificationActionType = ClassificationActionType = {}));
var AppealStatusValue;
(function (AppealStatusValue) {
    AppealStatusValue[AppealStatusValue["REVIEW_PENDING"] = 1] = "REVIEW_PENDING";
    AppealStatusValue[AppealStatusValue["CLASSIFICATION_UPHELD"] = 2] = "CLASSIFICATION_UPHELD";
    AppealStatusValue[AppealStatusValue["CLASSIFICATION_INVALIDATED"] = 3] = "CLASSIFICATION_INVALIDATED";
})(AppealStatusValue || (exports.AppealStatusValue = AppealStatusValue = {}));
var GuildMemberType;
(function (GuildMemberType) {
    GuildMemberType[GuildMemberType["OWNER"] = 1] = "OWNER";
    GuildMemberType[GuildMemberType["MEMBER"] = 2] = "MEMBER";
})(GuildMemberType || (exports.GuildMemberType = GuildMemberType = {}));
//# sourceMappingURL=AccountStandingResponse.js.map