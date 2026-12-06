"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.v1CompTypes = exports.MessageComponentType = exports.TextInputStyle = exports.ButtonStyle = exports.SeperatorSpacing = void 0;
var SeperatorSpacing;
(function (SeperatorSpacing) {
    SeperatorSpacing[SeperatorSpacing["Small"] = 1] = "Small";
    SeperatorSpacing[SeperatorSpacing["Large"] = 2] = "Large";
})(SeperatorSpacing || (exports.SeperatorSpacing = SeperatorSpacing = {}));
var ButtonStyle;
(function (ButtonStyle) {
    ButtonStyle[ButtonStyle["Primary"] = 1] = "Primary";
    ButtonStyle[ButtonStyle["Secondary"] = 2] = "Secondary";
    ButtonStyle[ButtonStyle["Success"] = 3] = "Success";
    ButtonStyle[ButtonStyle["Danger"] = 4] = "Danger";
    ButtonStyle[ButtonStyle["Link"] = 5] = "Link";
    ButtonStyle[ButtonStyle["Premium"] = 6] = "Premium";
})(ButtonStyle || (exports.ButtonStyle = ButtonStyle = {}));
var TextInputStyle;
(function (TextInputStyle) {
    TextInputStyle[TextInputStyle["Short"] = 1] = "Short";
    TextInputStyle[TextInputStyle["Paragraph"] = 2] = "Paragraph";
})(TextInputStyle || (exports.TextInputStyle = TextInputStyle = {}));
var MessageComponentType;
(function (MessageComponentType) {
    MessageComponentType[MessageComponentType["ActionRow"] = 1] = "ActionRow";
    MessageComponentType[MessageComponentType["Button"] = 2] = "Button";
    MessageComponentType[MessageComponentType["StringSelect"] = 3] = "StringSelect";
    MessageComponentType[MessageComponentType["TextInput"] = 4] = "TextInput";
    MessageComponentType[MessageComponentType["UserSelect"] = 5] = "UserSelect";
    MessageComponentType[MessageComponentType["RoleSelect"] = 6] = "RoleSelect";
    MessageComponentType[MessageComponentType["MentionableSelect"] = 7] = "MentionableSelect";
    MessageComponentType[MessageComponentType["ChannelSelect"] = 8] = "ChannelSelect";
    MessageComponentType[MessageComponentType["Section"] = 9] = "Section";
    MessageComponentType[MessageComponentType["TextDisplay"] = 10] = "TextDisplay";
    MessageComponentType[MessageComponentType["Thumbnail"] = 11] = "Thumbnail";
    MessageComponentType[MessageComponentType["MediaGallery"] = 12] = "MediaGallery";
    MessageComponentType[MessageComponentType["File"] = 13] = "File";
    MessageComponentType[MessageComponentType["Separator"] = 14] = "Separator";
    // 15 is unknown?
    MessageComponentType[MessageComponentType["ContentInventoryEntry"] = 16] = "ContentInventoryEntry";
    MessageComponentType[MessageComponentType["Container"] = 17] = "Container";
    MessageComponentType[MessageComponentType["Label"] = 18] = "Label";
    MessageComponentType[MessageComponentType["FileUpload"] = 19] = "FileUpload";
    MessageComponentType[MessageComponentType["CheckpointCard"] = 20] = "CheckpointCard";
    MessageComponentType[MessageComponentType["RadioGroup"] = 21] = "RadioGroup";
    MessageComponentType[MessageComponentType["CheckboxGroup"] = 22] = "CheckboxGroup";
    MessageComponentType[MessageComponentType["Checkbox"] = 23] = "Checkbox";
})(MessageComponentType || (exports.MessageComponentType = MessageComponentType = {}));
exports.v1CompTypes = new Set([MessageComponentType.ActionRow]);
//# sourceMappingURL=Components.js.map