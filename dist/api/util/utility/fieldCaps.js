"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUDIT_LOG_REASON_MAX = void 0;
exports.fieldCaps = fieldCaps;
exports.auditLogReason = auditLogReason;
exports.emojiCaps = emojiCaps;
exports.onboardingCaps = onboardingCaps;
exports.onboardingResponsesCaps = onboardingResponsesCaps;
exports.newMemberWelcomeCaps = newMemberWelcomeCaps;
exports.discoveryMetadataCaps = discoveryMetadataCaps;
const FieldError_1 = require("../../../util/util/FieldError");
exports.AUDIT_LOG_REASON_MAX = 512;
function fieldCaps() {
    const errors = {};
    const fail = (path, code, message) => {
        errors[path] ??= { code, message };
    };
    const text = (path, value, max, min = 0) => {
        if (value == null)
            return;
        if (typeof value !== "string")
            return fail(path, "BASE_TYPE_STRING", "Must be a string.");
        if (value.length > max || value.length < min)
            fail(path, min > 0 ? "BASE_TYPE_BAD_LENGTH" : "BASE_TYPE_MAX_LENGTH", min > 0 ? `Must be between ${min} and ${max} in length.` : `Must be ${max} or fewer in length.`);
    };
    const list = (path, value, max) => {
        if (value == null)
            return [];
        if (!Array.isArray(value)) {
            fail(path, "BASE_TYPE_ARRAY", "Must be an array.");
            return [];
        }
        if (value.length > max)
            fail(path, "BASE_TYPE_MAX_LENGTH", `Must be ${max} or fewer in length.`);
        return value.slice(0, max);
    };
    const texts = (path, value, maxItems, maxLength) => list(path, value, maxItems).forEach((item, i) => text(`${path}.${i}`, item, maxLength));
    const objects = (path, value, max) => list(path, value, max).map((item, i) => {
        if (item != null && typeof item === "object" && !Array.isArray(item))
            return [`${path}.${i}`, item];
        fail(`${path}.${i}`, "DICT_TYPE_CONVERT", "Must be an object.");
        return [`${path}.${i}`, {}];
    });
    const check = () => {
        if (Object.keys(errors).length)
            throw (0, FieldError_1.FieldErrors)(errors);
    };
    return { errors, fail, text, list, texts, objects, check };
}
function auditLogReason(header) {
    const raw = Array.isArray(header) ? header[0] : header;
    if (!raw)
        return undefined;
    const decoded = (() => {
        try {
            return decodeURIComponent(raw);
        }
        catch {
            return raw;
        }
    })();
    if (decoded.length > exports.AUDIT_LOG_REASON_MAX)
        throw (0, FieldError_1.FieldErrors)({
            "x-audit-log-reason": { code: "BASE_TYPE_MAX_LENGTH", message: `Must be ${exports.AUDIT_LOG_REASON_MAX} or fewer in length.` },
        });
    return decoded;
}
function emojiCaps(caps, path, emoji) {
    if (emoji == null || typeof emoji !== "object")
        return;
    const { id, name } = emoji;
    caps.text(`${path}.id`, id, 20);
    caps.text(`${path}.name`, name, 32);
}
function onboardingCaps(body) {
    const caps = fieldCaps();
    const input = (body ?? {});
    caps.texts("default_channel_ids", input.default_channel_ids, 500, 20);
    for (const [path, prompt] of caps.objects("prompts", input.prompts, 15)) {
        caps.text(`${path}.id`, prompt.id, 20);
        caps.text(`${path}.title`, prompt.title, 100);
        for (const [optionPath, option] of caps.objects(`${path}.options`, prompt.options, 50)) {
            caps.text(`${optionPath}.id`, option.id, 20);
            caps.text(`${optionPath}.title`, option.title, 50);
            caps.text(`${optionPath}.description`, option.description, 100);
            caps.texts(`${optionPath}.channel_ids`, option.channel_ids, 50, 20);
            caps.texts(`${optionPath}.role_ids`, option.role_ids, 50, 20);
            caps.text(`${optionPath}.emoji_id`, option.emoji_id, 20);
            caps.text(`${optionPath}.emoji_name`, option.emoji_name, 32);
            emojiCaps(caps, `${optionPath}.emoji`, option.emoji);
        }
    }
    caps.check();
}
function onboardingResponsesCaps(body) {
    const caps = fieldCaps();
    const input = (body ?? {});
    caps.texts("onboarding_responses", input.onboarding_responses, 750, 20);
    for (const key of ["onboarding_prompts_seen", "onboarding_responses_seen"]) {
        const seen = input[key];
        if (seen == null)
            continue;
        if (typeof seen !== "object" || Array.isArray(seen)) {
            caps.fail(key, "DICT_TYPE_CONVERT", "Must be an object.");
            continue;
        }
        const keys = Object.keys(seen);
        if (keys.length > 750)
            caps.fail(key, "BASE_TYPE_MAX_LENGTH", "Must be 750 or fewer in length.");
        keys.slice(0, 750).forEach((id) => caps.text(`${key}.${id.slice(0, 20)}`, id, 20));
    }
    caps.check();
}
function newMemberWelcomeCaps(body) {
    const caps = fieldCaps();
    const input = (body ?? {});
    const message = input.welcome_message;
    if (message != null && typeof message === "object") {
        caps.texts("welcome_message.author_ids", message.author_ids, 10, 20);
        caps.text("welcome_message.message", message.message, 300);
    }
    for (const [field, max] of [
        ["new_member_actions", 5],
        ["resource_channels", 7],
    ])
        for (const [path, item] of caps.objects(field, input[field], max)) {
            caps.text(`${path}.channel_id`, item.channel_id, 20);
            caps.text(`${path}.title`, item.title, 60);
            caps.text(`${path}.description`, item.description, 200);
            caps.text(`${path}.icon`, item.icon, 64);
            emojiCaps(caps, `${path}.emoji`, item.emoji);
        }
    caps.check();
}
function discoveryMetadataCaps(body) {
    const caps = fieldCaps();
    const input = (body ?? {});
    caps.text("about", input.about, 2400);
    caps.texts("social_links", input.social_links, 9, 256);
    for (const [path, reason] of caps.objects("reasons_to_join", input.reasons_to_join, 4)) {
        caps.text(`${path}.reason`, reason.reason, 100);
        caps.text(`${path}.emoji_id`, reason.emoji_id, 20);
        caps.text(`${path}.emoji_name`, reason.emoji_name, 32);
    }
    caps.check();
}
//# sourceMappingURL=fieldCaps.js.map