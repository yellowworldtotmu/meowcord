"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnverifiedEditError = exports.relayedAuthorship = exports.authoredRelay = exports.authorshipCutoff = void 0;
exports.guardIncoming = guardIncoming;
exports.attachStoredAuthorship = attachStoredAuthorship;
exports.acceptRelayAuthorship = acceptRelayAuthorship;
exports.reportAuthorshipMismatch = reportAuthorshipMismatch;
exports.homeAuthorship = homeAuthorship;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federationMedia_1 = require("./federationMedia");
const federationMoves_1 = require("./federationMoves");
const federationNetwork_1 = require("./federationNetwork");
const STATE_ID = "authorship";
const SEEN_LIMIT = 20_000;
const seen = new Map();
let cutoff = null;
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const listOf = (value) => (Array.isArray(value) ? value : []);
const authorshipCutoff = () => {
    cutoff ??= (async () => {
        const stored = await database_1.FederationState.findOne({ where: { id: STATE_ID }, select: { id: true, accepted_at: true } });
        if (stored?.accepted_at)
            return stored.accepted_at.getTime();
        await database_1.FederationState.insert({ id: STATE_ID, accepted_at: new Date() }).catch(() => undefined);
        const row = await database_1.FederationState.findOne({ where: { id: STATE_ID }, select: { id: true, accepted_at: true } });
        return row?.accepted_at?.getTime() ?? Date.now();
    })();
    cutoff.catch(() => {
        cutoff = null;
    });
    return cutoff;
};
exports.authorshipCutoff = authorshipCutoff;
const keyOf = async (instance) => {
    if (instance === (0, federationNetwork_1.ownInstance)())
        return util_1.FederationKey.publicKey;
    return (await (0, federationNetwork_1.trustFor)(instance).catch(() => null))?.public_key ?? null;
};
async function guardIncoming(value, host) {
    const keys = new Map();
    for (const instance of (0, util_1.authorshipInstances)(value, host))
        keys.set(instance, await keyOf(instance));
    if (seen.size > SEEN_LIMIT)
        seen.clear();
    const refusals = [];
    const result = (0, util_1.guardWireMessages)(value, {
        host,
        keys,
        seen,
        aliases: (0, federationMoves_1.authorshipAliases)(),
        onRefused: (message, reason) => refusals.push(`${message.id} by ${message.author?.id}: ${reason}`),
    });
    if (refusals.length)
        console.warn(`[Federation] ${host} sent ${refusals.length} message${refusals.length === 1 ? "" : "s"} whose author this instance couldn't confirm: ${refusals.slice(0, 3).join("; ")}`);
    return result;
}
async function attachStoredAuthorship(wire) {
    const own = (0, federationNetwork_1.ownInstance)();
    const wanted = new Map();
    (0, util_1.visitWireMessages)(wire, (message) => {
        if (typeof message[util_1.AUTHORSHIP_FIELD] === "string" || (0, util_1.isHostStatementType)(message))
            return;
        const author = (0, util_1.parseCanonicalId)(message.author.id);
        const id = (0, util_1.parseCanonicalId)(message.id);
        if (!author || author.instance === own || !id || id.instance !== own)
            return;
        wanted.set(id.id, [...(wanted.get(id.id) ?? []), message]);
    });
    const ids = [...wanted.keys()];
    for (let offset = 0; offset < ids.length; offset += 500) {
        const rows = await database_1.Message.createQueryBuilder("message")
            .select(["message.id", "message.authorship"])
            .where("message.id IN (:...ids)", { ids: ids.slice(offset, offset + 500) })
            .getMany();
        for (const row of rows)
            if (row.authorship)
                for (const message of wanted.get(row.id) ?? [])
                    message[util_1.AUTHORSHIP_FIELD] = row.authorship;
    }
    return wire;
}
const decodedSegments = (path) => path
    .split("?")[0]
    .split("/")
    .filter(Boolean)
    .map((segment) => {
    try {
        return decodeURIComponent(segment);
    }
    catch {
        return segment;
    }
});
const authoredRelay = (method, path) => {
    const [root, channel, sub, message, ...rest] = decodedSegments(path);
    if (root !== "channels" || !channel)
        return null;
    if (method === "POST" && sub === "messages" && message === undefined)
        return { kind: "create", channel, message: null };
    if (method === "PATCH" && sub === "messages" && message && !rest.length)
        return { kind: "edit", channel, message };
    if (method === "POST" && sub === "threads" && message === undefined)
        return { kind: "thread", channel, message: null };
    return null;
};
exports.authoredRelay = authoredRelay;
const badAuthorship = (message) => new util_1.FederationRequestError("bad_authorship", message, 400);
async function acceptRelayAuthorship(sender, actor, method, path, token) {
    if (token === undefined || token === null)
        return null;
    const plan = (0, exports.authoredRelay)(method, path);
    if (!plan)
        return null;
    const statement = (0, util_1.readAuthorship)(token);
    if (!statement)
        throw badAuthorship("The authorship statement isn't readable");
    if (statement.v !== util_1.AUTHORSHIP_VERSION)
        return token;
    const key = (await (0, federationNetwork_1.trustFor)(sender).catch(() => null))?.public_key;
    if (!key || !(0, util_1.openAuthorship)(token, key))
        throw badAuthorship("The authorship statement doesn't verify against the sender's key");
    if (statement.author !== actor)
        throw badAuthorship("The authorship statement names another author");
    if (statement.channel !== plan.channel || statement.message !== plan.message || statement.thread !== (plan.kind === "thread"))
        throw badAuthorship("The authorship statement names another channel or message");
    if (Math.abs(Date.parse(statement.at) - Date.now()) > util_1.AUTHORSHIP_WINDOW)
        throw badAuthorship("The authorship statement is too old or dated in the future");
    return token;
}
async function reportAuthorshipMismatch(sender, token, answer) {
    if (!(0, util_1.isWireMessage)(answer))
        return;
    const result = (0, util_1.checkAuthorship)(answer, token, { publicKey: (await (0, federationNetwork_1.trustFor)(sender).catch(() => null))?.public_key });
    if (!result.ok)
        console.warn(`[Federation] The authorship statement from ${sender} for message ${answer.id} doesn't match what this instance stored: ${result.reason}`);
}
const relayedAuthorship = (req) => {
    if (!req.federationRelay)
        return undefined;
    const header = req.headers[util_1.AUTHORSHIP_HEADER];
    return typeof header === "string" && (0, util_1.readAuthorship)(header) ? header : undefined;
};
exports.relayedAuthorship = relayedAuthorship;
const sha256 = (bytes) => node_crypto_1.default.createHash("sha256").update(bytes).digest("base64url");
const declaredAttachments = (attachments, files) => {
    const declared = listOf(attachments).filter(isObject);
    const isStub = (attachment) => !("url" in attachment) && !("uploaded_filename" in attachment);
    const stubs = declared.filter(isStub);
    const cloud = declared
        .filter((attachment) => typeof attachment.uploaded_filename === "string")
        .map((attachment) => {
        const name = attachment.uploaded_filename;
        const record = (0, federationMedia_1.forwardedUpload)(name);
        return {
            filename: name.split("/").pop() ?? "",
            description: typeof attachment.description === "string" ? attachment.description : null,
            size: record?.size ?? null,
            sha256: record?.sha256 ?? null,
        };
    });
    const uploaded = files.map((file, index) => {
        const slot = /(\d+)\]?$/.exec(file.field)?.[1] ?? String(index);
        const meta = stubs.find((stub) => String(stub.id) === slot);
        const bytes = Buffer.from(file.data, "base64");
        return {
            filename: (typeof meta?.filename === "string" && meta.filename) || file.filename,
            description: typeof meta?.description === "string" ? meta.description : null,
            size: bytes.length,
            sha256: sha256(bytes),
        };
    });
    return [...cloud, ...uploaded];
};
class UnverifiedEditError extends util_1.FederationRequestError {
    constructor(host) {
        super("unverified_message", `${host} returned a version of this message that this instance can't confirm you wrote, so it won't sign the edit`, 409);
    }
}
exports.UnverifiedEditError = UnverifiedEditError;
async function homeAuthorship(options) {
    const plan = (0, exports.authoredRelay)(options.method, options.path);
    if (!plan || !util_1.FederationKey.ready)
        return null;
    const author = `@${options.user_id}@${(0, federationNetwork_1.ownInstance)()}`;
    const body = isObject(options.body) ? options.body : {};
    if (plan.kind === "create")
        return (0, util_1.signAuthorship)({
            author,
            channel: plan.channel,
            nonce: body.nonce === undefined || body.nonce === null ? null : String(body.nonce),
            attachments: declaredAttachments(body.attachments, options.files),
        }, body, util_1.FederationKey.privateKey);
    if (plan.kind === "thread") {
        if (!isObject(body.message))
            return null;
        return (0, util_1.signAuthorship)({ author, channel: plan.channel, thread: true, attachments: declaredAttachments(body.message.attachments, options.files) }, body.message, util_1.FederationKey.privateKey);
    }
    const current = (0, federationMoves_1.normalizeMoved)(await options.current().catch(() => null));
    if (!(0, util_1.isWireMessage)(current) || current.author.id !== author)
        return null;
    const token = current[util_1.AUTHORSHIP_FIELD];
    const check = (0, util_1.checkAuthorship)(current, token, { publicKey: util_1.FederationKey.publicKey, aliases: (0, federationMoves_1.authorshipAliases)() });
    const created = (0, util_1.snowflakeTime)(current.id);
    const legacy = (token === undefined || token === null) && created !== null && created < (await (0, exports.authorshipCutoff)());
    if (!check.ok && !legacy)
        throw new UnverifiedEditError(options.host);
    const pairs = check.ok ? ((0, util_1.attachmentsMatch)(check.statement.attachments, current) ?? []) : [];
    const shaOf = (id) => pairs.find((pair) => pair.attachment.id === id)?.signed.sha256 ?? null;
    const existing = listOf(current.attachments).filter(isObject);
    const entryOf = (attachment) => ({
        filename: typeof attachment.filename === "string" ? attachment.filename : "",
        description: typeof attachment.description === "string" ? attachment.description : null,
        size: Number.isSafeInteger(attachment.size) ? attachment.size : null,
        sha256: shaOf(attachment.id),
    });
    const attachments = body.attachments === undefined || body.attachments === null
        ? existing.map(entryOf)
        : listOf(body.attachments)
            .filter(isObject)
            .flatMap((attachment) => {
            if (typeof attachment.uploaded_filename === "string")
                return declaredAttachments([attachment], []);
            const kept = existing.find((entry) => entry.id === attachment.id);
            return kept ? [entryOf(kept)] : [];
        });
    const merged = {
        ...current,
        content: body.content === undefined ? current.content : (body.content ?? ""),
        embeds: body.embeds === undefined ? current.embeds : (body.embeds ?? []),
    };
    return (0, util_1.signAuthorship)({ author, channel: plan.channel, message: plan.message, attachments }, merged, util_1.FederationKey.privateKey);
}
//# sourceMappingURL=federationAuthorship.js.map