"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unverifiedAuthor = exports.isHostStatementType = exports.isHostAuthored = exports.carriesAuthoredFields = exports.isWireMessage = exports.authorshipSignature = exports.openAuthorship = exports.readAuthorship = exports.signAuthorship = exports.encodeAuthorship = exports.attachmentsMatch = exports.messageAttachments = exports.contentDigest = exports.authoredContent = exports.canonicalJson = exports.snowflakeTime = exports.attachmentName = exports.authoredText = exports.HOST_MESSAGE_TYPES = exports.UNVERIFIED_AUTHOR_ID = exports.SNOWFLAKE_EPOCH = exports.AUTHORSHIP_TOKEN_LIMIT = exports.AUTHORSHIP_WINDOW = exports.AUTHORSHIP_HEADER = exports.AUTHORSHIP_STATE_FIELD = exports.AUTHORSHIP_FIELD = exports.AUTHORSHIP_VERSION = void 0;
exports.checkAuthorship = checkAuthorship;
exports.visitWireMessages = visitWireMessages;
exports.authorshipInstances = authorshipInstances;
exports.guardWireMessages = guardWireMessages;
exports.applyAuthorshipPlaceholders = applyAuthorshipPlaceholders;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const Protocol_1 = require("./Protocol");
exports.AUTHORSHIP_VERSION = 1;
exports.AUTHORSHIP_FIELD = "meowcord_authorship";
exports.AUTHORSHIP_STATE_FIELD = "meowcord_authorship_state";
exports.AUTHORSHIP_HEADER = "x-meowcord-authorship";
exports.AUTHORSHIP_WINDOW = 10 * 60 * 1000;
exports.AUTHORSHIP_TOKEN_LIMIT = 16 * 1024;
exports.SNOWFLAKE_EPOCH = 1420070400000;
exports.UNVERIFIED_AUTHOR_ID = "1000000000000001";
exports.HOST_MESSAGE_TYPES = new Set([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 21, 22, 24, 25, 27, 28, 29, 30, 31, 32, 36, 37, 38, 39, 44, 46, 52, 53, 54, 55,
]);
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const objectOf = (value) => (isObject(value) ? value : {});
const listOf = (value) => (Array.isArray(value) ? value : []);
const textOf = (value) => (typeof value === "string" ? value : null);
const authoredText = (value) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "");
exports.authoredText = authoredText;
const attachmentName = (value) => (typeof value === "string" ? value.replaceAll(" ", "_").replace(/[^a-zA-Z0-9._-]+/g, "") : "");
exports.attachmentName = attachmentName;
const snowflakeTime = (id) => {
    const raw = (0, Protocol_1.parseCanonicalId)(id)?.id ?? (typeof id === "string" ? id : "");
    if (!/^\d{1,20}$/.test(raw))
        return null;
    return Number(BigInt(raw) >> 22n) + exports.SNOWFLAKE_EPOCH;
};
exports.snowflakeTime = snowflakeTime;
const canonicalJson = (value) => {
    if (Array.isArray(value))
        return `[${value.map((entry) => (0, exports.canonicalJson)(entry)).join(",")}]`;
    if (isObject(value))
        return `{${Object.keys(value)
            .filter((key) => value[key] !== undefined)
            .sort()
            .map((key) => `${JSON.stringify(key)}:${(0, exports.canonicalJson)(value[key])}`)
            .join(",")}}`;
    return JSON.stringify(value ?? null);
};
exports.canonicalJson = canonicalJson;
const isRichEmbed = (embed) => (typeof embed.type === "string" && embed.type ? embed.type : "rich") === "rich";
const authoredContent = (message) => {
    const reference = objectOf(message.message_reference);
    const poll = isObject(message.poll) ? message.poll : null;
    const stickers = [
        ...listOf(message.sticker_ids).filter((id) => typeof id === "string"),
        ...[...listOf(message.sticker_items), ...listOf(message.stickers)].flatMap((sticker) => (isObject(sticker) && typeof sticker.id === "string" ? [sticker.id] : [])),
    ];
    return {
        content: (0, exports.authoredText)(message.content),
        embeds: listOf(message.embeds)
            .filter(isObject)
            .filter(isRichEmbed)
            .map((embed) => ({
            title: textOf(embed.title),
            description: textOf(embed.description),
            url: textOf(embed.url),
            author: textOf(objectOf(embed.author).name),
            footer: textOf(objectOf(embed.footer).text),
            fields: listOf(embed.fields)
                .filter(isObject)
                .map((field) => [textOf(field.name), textOf(field.value)]),
        })),
        stickers: [...new Set(stickers)].sort(),
        reference: typeof reference.message_id === "string" ? { message_id: reference.message_id, type: Number(reference.type ?? 0) || 0 } : null,
        poll: poll
            ? {
                question: textOf(objectOf(poll.question).text) ?? "",
                answers: listOf(poll.answers).map((answer) => textOf(objectOf(objectOf(answer).poll_media).text) ?? ""),
                multiselect: poll.allow_multiselect === true,
            }
            : null,
    };
};
exports.authoredContent = authoredContent;
const contentDigest = (message) => (0, Protocol_1.toBase64Url)(node_crypto_1.default
    .createHash("sha256")
    .update((0, exports.canonicalJson)((0, exports.authoredContent)(message)), "utf8")
    .digest());
exports.contentDigest = contentDigest;
const messageAttachments = (message) => listOf(message.attachments)
    .filter(isObject)
    .map((attachment) => ({
    id: textOf(attachment.id),
    filename: (0, exports.attachmentName)(attachment.filename),
    description: textOf(attachment.description) || null,
    size: Number.isSafeInteger(attachment.size) ? attachment.size : null,
}));
exports.messageAttachments = messageAttachments;
const attachmentsMatch = (signed, message) => {
    const actual = (0, exports.messageAttachments)(message);
    if (actual.length !== signed.length)
        return null;
    const left = [...signed];
    const pairs = [];
    for (const attachment of actual) {
        const index = left.findIndex((entry) => entry.filename === attachment.filename && entry.description === attachment.description && (entry.size === null || entry.size === attachment.size));
        if (index === -1)
            return null;
        pairs.push({ attachment, signed: left[index] });
        left.splice(index, 1);
    }
    return pairs;
};
exports.attachmentsMatch = attachmentsMatch;
const encodeAuthorship = (statement, privateKey) => {
    const bytes = Buffer.from(JSON.stringify(statement), "utf8");
    return `${(0, Protocol_1.toBase64Url)(bytes)}.${(0, Protocol_1.toBase64Url)(node_crypto_1.default.sign(null, bytes, privateKey))}`;
};
exports.encodeAuthorship = encodeAuthorship;
const signAuthorship = (input, authored, privateKey) => (0, exports.encodeAuthorship)({
    type: "message_authorship",
    v: exports.AUTHORSHIP_VERSION,
    author: input.author,
    channel: input.channel,
    thread: !!input.thread,
    message: input.message ?? null,
    nonce: input.nonce ?? null,
    at: (input.at ?? new Date()).toISOString(),
    content: (0, exports.contentDigest)(authored),
    attachments: (input.attachments ?? []).map((entry) => ({
        filename: (0, exports.attachmentName)(entry.filename),
        description: entry.description || null,
        size: Number.isSafeInteger(entry.size) ? entry.size : null,
        sha256: typeof entry.sha256 === "string" ? entry.sha256 : null,
    })),
}, privateKey);
exports.signAuthorship = signAuthorship;
const isAttachment = (value) => isObject(value) &&
    typeof value.filename === "string" &&
    (value.description === null || typeof value.description === "string") &&
    (value.size === null || Number.isSafeInteger(value.size)) &&
    (value.sha256 === null || typeof value.sha256 === "string");
const readAuthorship = (token) => {
    if (typeof token !== "string" || token.length > exports.AUTHORSHIP_TOKEN_LIMIT)
        return null;
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra !== undefined)
        return null;
    try {
        const parsed = JSON.parse((0, Protocol_1.fromBase64Url)(payload).toString("utf8"));
        if (!isObject(parsed) || parsed.type !== "message_authorship" || typeof parsed.v !== "number")
            return null;
        if (typeof parsed.author !== "string" || typeof parsed.channel !== "string" || typeof parsed.at !== "string" || typeof parsed.content !== "string")
            return null;
        if (parsed.message !== null && typeof parsed.message !== "string")
            return null;
        if (parsed.nonce !== null && typeof parsed.nonce !== "string")
            return null;
        if (typeof parsed.thread !== "boolean" || !Array.isArray(parsed.attachments) || !parsed.attachments.every(isAttachment))
            return null;
        if (Number.isNaN(Date.parse(parsed.at)))
            return null;
        return parsed;
    }
    catch {
        return null;
    }
};
exports.readAuthorship = readAuthorship;
const openAuthorship = (token, publicKey) => {
    const statement = (0, exports.readAuthorship)(token);
    if (!statement)
        return null;
    const [payload, signature] = token.split(".");
    try {
        const signatureBytes = (0, Protocol_1.fromBase64Url)(signature);
        if (signatureBytes.length !== 64)
            return null;
        const key = typeof publicKey === "string" ? (0, Protocol_1.publicKeyFromRaw)(publicKey) : publicKey;
        return node_crypto_1.default.verify(null, (0, Protocol_1.fromBase64Url)(payload), key, signatureBytes) ? statement : null;
    }
    catch {
        return null;
    }
};
exports.openAuthorship = openAuthorship;
const authorshipSignature = (token) => token.split(".")[1] ?? "";
exports.authorshipSignature = authorshipSignature;
function checkAuthorship(message, token, options) {
    const fail = (reason) => ({ ok: false, reason });
    if (typeof token !== "string")
        return fail("no statement");
    if (!options.publicKey)
        return fail("no key for the author's instance");
    const statement = (0, exports.openAuthorship)(token, options.publicKey);
    if (!statement)
        return fail("the statement doesn't verify");
    if (statement.v !== exports.AUTHORSHIP_VERSION)
        return fail(`statement version ${statement.v} isn't known`);
    const author = objectOf(message.author);
    const same = (signed, current) => signed === current ||
        (!!options.aliases && typeof signed === "string" && typeof current === "string" && options.aliases.resolve(signed) === options.aliases.resolve(current));
    if (!same(statement.author, author.id))
        return fail("the statement names another author");
    if (statement.thread) {
        if (statement.message !== null || message.id !== message.channel_id)
            return fail("the statement starts a thread, but this message doesn't");
    }
    else if (!same(statement.channel, message.channel_id))
        return fail("the statement names another channel");
    const now = options.now ?? Date.now();
    const at = Date.parse(statement.at);
    if (at > now + exports.AUTHORSHIP_WINDOW)
        return fail("the statement is dated in the future");
    const created = (0, exports.snowflakeTime)(message.id);
    if (created === null)
        return fail("the message id isn't a snowflake");
    if (statement.message !== null) {
        if (!same(statement.message, message.id))
            return fail("the statement names another message");
        if (at < created - exports.AUTHORSHIP_WINDOW)
            return fail("the statement is older than the message");
    }
    else {
        if (Math.abs(created - at) > exports.AUTHORSHIP_WINDOW)
            return fail("the message wasn't created when the statement was signed");
        if (message.nonce !== undefined && message.nonce !== null && String(message.nonce) !== statement.nonce)
            return fail("the statement names another nonce");
    }
    if (statement.content !== (0, exports.contentDigest)(message) && !options.aliases?.variants(message).some((variant) => (0, exports.contentDigest)(variant) === statement.content))
        return fail("the content doesn't match the statement");
    if (!(0, exports.attachmentsMatch)(statement.attachments, message))
        return fail("the attachments don't match the statement");
    if (statement.message === null && options.seen) {
        const signature = (0, exports.authorshipSignature)(token);
        const earlier = options.seen.get(signature);
        if (earlier && earlier !== message.id)
            return fail("the statement was already used for another message");
        options.seen.set(signature, message.id);
    }
    return { ok: true, statement };
}
const isWireMessage = (value) => isObject(value) &&
    typeof value.id === "string" &&
    typeof value.channel_id === "string" &&
    isObject(value.author) &&
    ("content" in value || "attachments" in value || "embeds" in value || "type" in value);
exports.isWireMessage = isWireMessage;
const AUTHORED_UPDATE_KEYS = ["content", "attachments", "sticker_items", "stickers", "poll", "message_snapshots", "components"];
const carriesAuthoredFields = (value) => AUTHORED_UPDATE_KEYS.some((key) => key in value) || listOf(value.embeds).some((embed) => isObject(embed) && isRichEmbed(embed));
exports.carriesAuthoredFields = carriesAuthoredFields;
const MAX_DEPTH = 64;
function visitWireMessages(value, visit) {
    const walk = (node, depth) => {
        if (depth > MAX_DEPTH)
            return;
        if (Array.isArray(node)) {
            for (const entry of node)
                walk(entry, depth + 1);
            return;
        }
        if (!isObject(node))
            return;
        for (const [key, child] of Object.entries(node))
            if (key !== "encrypted" && child && typeof child === "object")
                walk(child, depth + 1);
        if ((0, exports.isWireMessage)(node))
            visit(node, depth === 0);
    };
    walk(value, 0);
}
const isHostAuthored = (message, host) => (0, Protocol_1.parseCanonicalId)(objectOf(message.author).id)?.instance === host;
exports.isHostAuthored = isHostAuthored;
const isHostStatementType = (message) => exports.HOST_MESSAGE_TYPES.has(Number(message.type));
exports.isHostStatementType = isHostStatementType;
function authorshipInstances(value, host) {
    const instances = new Set();
    visitWireMessages(value, (message) => {
        const instance = (0, Protocol_1.parseCanonicalId)(objectOf(message.author).id)?.instance;
        if (instance && instance !== host && !(0, exports.isHostStatementType)(message))
            instances.add(instance);
    });
    return instances;
}
function guardWireMessages(value, options) {
    let top = null;
    let refused = 0;
    visitWireMessages(value, (message, isTop) => {
        const token = message[exports.AUTHORSHIP_FIELD];
        delete message[exports.AUTHORSHIP_FIELD];
        delete message[exports.AUTHORSHIP_STATE_FIELD];
        if ((0, exports.isHostAuthored)(message, options.host) || (0, exports.isHostStatementType)(message))
            return;
        const instance = (0, Protocol_1.parseCanonicalId)(objectOf(message.author).id)?.instance;
        let state;
        if (!instance)
            state = "unverified";
        else if (token === undefined || token === null) {
            state = "unverified";
            options.onRefused?.(message, "no statement");
        }
        else {
            const result = checkAuthorship(message, token, { publicKey: options.keys.get(instance), now: options.now, seen: options.seen, aliases: options.aliases });
            state = result.ok ? "verified" : "unverified";
            if (!result.ok)
                options.onRefused?.(message, result.reason);
        }
        if (state === "unverified")
            refused++;
        if (!/https?:\/\//i.test(typeof message.content === "string" ? message.content : ""))
            message.embeds = listOf(message.embeds).filter((embed) => isObject(embed) && isRichEmbed(embed));
        message[exports.AUTHORSHIP_STATE_FIELD] = state;
        if (isTop)
            top = state;
    });
    return { top, refused };
}
const unverifiedAuthor = () => ({
    id: exports.UNVERIFIED_AUTHOR_ID,
    username: "unverified",
    global_name: "Unverified author",
    discriminator: "0",
    avatar: null,
    avatar_decoration_data: null,
    banner: null,
    public_flags: 0,
    bot: false,
    system: false,
});
exports.unverifiedAuthor = unverifiedAuthor;
function applyAuthorshipPlaceholders(value) {
    const walk = (node, depth) => {
        if (depth > MAX_DEPTH)
            return;
        if (Array.isArray(node)) {
            for (const entry of node)
                walk(entry, depth + 1);
            return;
        }
        if (!isObject(node))
            return;
        for (const [key, child] of Object.entries(node))
            if (key !== "encrypted" && child && typeof child === "object")
                walk(child, depth + 1);
        if (node[exports.AUTHORSHIP_STATE_FIELD] !== "unverified")
            return;
        node.author = (0, exports.unverifiedAuthor)();
        delete node.member;
        delete node.interaction;
        delete node.interaction_metadata;
    };
    walk(value, 0);
    return value;
}
//# sourceMappingURL=Authorship.js.map