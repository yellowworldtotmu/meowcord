"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForumLayout = exports.ForumSortOrder = exports.ChannelPermissionOverwriteType = exports.ChannelType = void 0;
exports.isTextChannel = isTextChannel;
const HTTPError_1 = require("lambert-server/HTTPError");
var ChannelType;
(function (ChannelType) {
    ChannelType[ChannelType["GUILD_TEXT"] = 0] = "GUILD_TEXT";
    ChannelType[ChannelType["DM"] = 1] = "DM";
    ChannelType[ChannelType["GUILD_VOICE"] = 2] = "GUILD_VOICE";
    ChannelType[ChannelType["GROUP_DM"] = 3] = "GROUP_DM";
    ChannelType[ChannelType["GUILD_CATEGORY"] = 4] = "GUILD_CATEGORY";
    ChannelType[ChannelType["GUILD_NEWS"] = 5] = "GUILD_NEWS";
    ChannelType[ChannelType["GUILD_STORE"] = 6] = "GUILD_STORE";
    ChannelType[ChannelType["GUILD_LFG"] = 7] = "GUILD_LFG";
    ChannelType[ChannelType["LFG_GROUP_DM"] = 8] = "LFG_GROUP_DM";
    ChannelType[ChannelType["THREAD_ALPHA"] = 9] = "THREAD_ALPHA";
    ChannelType[ChannelType["GUILD_NEWS_THREAD"] = 10] = "GUILD_NEWS_THREAD";
    ChannelType[ChannelType["GUILD_PUBLIC_THREAD"] = 11] = "GUILD_PUBLIC_THREAD";
    ChannelType[ChannelType["GUILD_PRIVATE_THREAD"] = 12] = "GUILD_PRIVATE_THREAD";
    ChannelType[ChannelType["GUILD_STAGE_VOICE"] = 13] = "GUILD_STAGE_VOICE";
    ChannelType[ChannelType["GUILD_DIRECTORY"] = 14] = "GUILD_DIRECTORY";
    ChannelType[ChannelType["GUILD_FORUM"] = 15] = "GUILD_FORUM";
    ChannelType[ChannelType["GUILD_MEDIA"] = 16] = "GUILD_MEDIA";
    ChannelType[ChannelType["LOBBY"] = 17] = "LOBBY";
    ChannelType[ChannelType["EPHEMERAL_DM"] = 18] = "EPHEMERAL_DM";
    ChannelType[ChannelType["UNHANDLED"] = 255] = "UNHANDLED";
})(ChannelType || (exports.ChannelType = ChannelType = {}));
var ChannelPermissionOverwriteType;
(function (ChannelPermissionOverwriteType) {
    ChannelPermissionOverwriteType[ChannelPermissionOverwriteType["role"] = 0] = "role";
    ChannelPermissionOverwriteType[ChannelPermissionOverwriteType["member"] = 1] = "member";
    ChannelPermissionOverwriteType[ChannelPermissionOverwriteType["group"] = 2] = "group";
})(ChannelPermissionOverwriteType || (exports.ChannelPermissionOverwriteType = ChannelPermissionOverwriteType = {}));
var ForumSortOrder;
(function (ForumSortOrder) {
    ForumSortOrder[ForumSortOrder["LATEST_ACTIVITY"] = 0] = "LATEST_ACTIVITY";
    ForumSortOrder[ForumSortOrder["CREATION_DATE"] = 1] = "CREATION_DATE";
})(ForumSortOrder || (exports.ForumSortOrder = ForumSortOrder = {}));
var ForumLayout;
(function (ForumLayout) {
    ForumLayout[ForumLayout["DEFAULT"] = 0] = "DEFAULT";
    ForumLayout[ForumLayout["LIST"] = 1] = "LIST";
    ForumLayout[ForumLayout["GRID"] = 2] = "GRID";
})(ForumLayout || (exports.ForumLayout = ForumLayout = {}));
// TODO: probably more props
function isTextChannel(type) {
    switch (type) {
        case ChannelType.GUILD_STORE:
        case ChannelType.GUILD_CATEGORY:
        case ChannelType.GUILD_FORUM:
        case ChannelType.GUILD_DIRECTORY:
            throw new HTTPError_1.HTTPError("not a text channel", 400);
        case ChannelType.DM:
        case ChannelType.GROUP_DM:
        case ChannelType.GUILD_NEWS:
        case ChannelType.GUILD_VOICE:
        case ChannelType.GUILD_STAGE_VOICE:
        case ChannelType.GUILD_NEWS_THREAD:
        case ChannelType.GUILD_PUBLIC_THREAD:
        case ChannelType.GUILD_PRIVATE_THREAD:
        case ChannelType.GUILD_TEXT:
            return true;
        default:
            throw new HTTPError_1.HTTPError("unimplemented", 400);
    }
}
//# sourceMappingURL=Channel.js.map