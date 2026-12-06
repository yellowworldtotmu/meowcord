"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttachmentFlags = void 0;
var AttachmentFlags;
(function (AttachmentFlags) {
    AttachmentFlags[AttachmentFlags["IS_CLIP"] = 1] = "IS_CLIP";
    AttachmentFlags[AttachmentFlags["IS_THUMBNAIL"] = 2] = "IS_THUMBNAIL";
    AttachmentFlags[AttachmentFlags["IS_REMIX"] = 4] = "IS_REMIX";
    AttachmentFlags[AttachmentFlags["IS_SPOILER"] = 8] = "IS_SPOILER";
    AttachmentFlags[AttachmentFlags["CONTAINS_EXPLICIT_MEDIA"] = 16] = "CONTAINS_EXPLICIT_MEDIA";
    AttachmentFlags[AttachmentFlags["IS_ANIMATED"] = 32] = "IS_ANIMATED";
    AttachmentFlags[AttachmentFlags["CONTAINS_GORE_CONTENT"] = 64] = "CONTAINS_GORE_CONTENT";
    AttachmentFlags[AttachmentFlags["CONTAINS_SELF_HARM_CONTENT"] = 128] = "CONTAINS_SELF_HARM_CONTENT";
})(AttachmentFlags || (exports.AttachmentFlags = AttachmentFlags = {}));
//# sourceMappingURL=Attachments.js.map