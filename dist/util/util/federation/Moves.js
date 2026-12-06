"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanPreviousIds = exports.renameCanonical = exports.renamedHandle = exports.cleanRegistryMoves = exports.readMoveStatement = exports.signMoveStatement = exports.isEnvelope = exports.MOVE_CLOCK_SKEW = exports.MAX_PREVIOUS_IDS = exports.MAX_MOVE_HOPS = exports.MOVE_STATEMENT_VERSION = exports.MOVE_STATEMENT_TYPE = void 0;
exports.verifyMoveProof = verifyMoveProof;
exports.moveAliases = moveAliases;
exports.resolveInstance = resolveInstance;
exports.mapCanonicals = mapCanonicals;
exports.moveRefusal = moveRefusal;
const Protocol_1 = require("./Protocol");
exports.MOVE_STATEMENT_TYPE = "instance_move";
exports.MOVE_STATEMENT_VERSION = 1;
exports.MAX_MOVE_HOPS = 8;
exports.MAX_PREVIOUS_IDS = 10;
exports.MOVE_CLOCK_SKEW = 5 * 60 * 1000;
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const isEnvelope = (value) => isObject(value) && typeof value.payload === "string" && typeof value.signature === "string" && typeof value.key_id === "string";
exports.isEnvelope = isEnvelope;
const signMoveStatement = (options) => (0, Protocol_1.signEnvelope)({
    type: exports.MOVE_STATEMENT_TYPE,
    v: exports.MOVE_STATEMENT_VERSION,
    from: options.from,
    to: options.to,
    at: options.at.toISOString(),
    public_key: options.publicKey,
}, options.privateKey, options.from);
exports.signMoveStatement = signMoveStatement;
const readMoveStatement = (envelope) => {
    if (!(0, exports.isEnvelope)(envelope) || !/^[A-Za-z0-9_-]{1,4096}$/.test(envelope.payload))
        return null;
    try {
        const payload = JSON.parse(Buffer.from(envelope.payload, "base64url").toString("utf8"));
        if (!isObject(payload) || payload.type !== exports.MOVE_STATEMENT_TYPE || payload.v !== exports.MOVE_STATEMENT_VERSION)
            return null;
        if (!(0, Protocol_1.isInstanceId)(payload.from) || !(0, Protocol_1.isInstanceId)(payload.to) || typeof payload.at !== "string" || Number.isNaN(Date.parse(payload.at)))
            return null;
        if (!(0, Protocol_1.isPublicKey)(payload.public_key) || envelope.key_id !== payload.from)
            return null;
        return payload;
    }
    catch {
        return null;
    }
};
exports.readMoveStatement = readMoveStatement;
function verifyMoveProof(options) {
    const fail = (reason) => ({ ok: false, reason });
    if (options.from === options.to)
        return fail("the move names the same id twice");
    if (!options.knownKey)
        return fail(`there is no key on record for ${options.from}`);
    if (!(0, exports.isEnvelope)(options.proof))
        return fail("the move carries no signed proof");
    let opened;
    try {
        opened = (0, Protocol_1.openEnvelope)(options.proof, options.knownKey);
    }
    catch (error) {
        return fail(`the proof doesn't verify against the key on record for ${options.from}: ${error.message}`);
    }
    const { payload } = opened;
    if (payload.type === exports.MOVE_STATEMENT_TYPE) {
        const statement = (0, exports.readMoveStatement)(options.proof);
        if (!statement)
            return fail("the move statement is malformed");
        if (statement.from !== options.from || statement.to !== options.to)
            return fail("the move statement names other ids");
        if (Date.parse(statement.at) > (options.now ?? Date.now()) + exports.MOVE_CLOCK_SKEW)
            return fail("the move statement is dated in the future");
        return { ok: true, kind: "statement", newKey: statement.public_key, at: statement.at };
    }
    if (payload.type === "announce") {
        if (payload.id !== options.to || opened.key_id !== options.to)
            return fail("the announce names another instance");
        return { ok: true, kind: "announce", newKey: options.knownKey, at: null };
    }
    return fail("the proof is neither a move statement nor an announce");
}
const cleanRegistryMoves = (value) => (Array.isArray(value) ? value : []).slice(0, 1000).flatMap((entry) => {
    if (!isObject(entry) || !(0, Protocol_1.isInstanceId)(entry.from) || !(0, Protocol_1.isInstanceId)(entry.to) || entry.from === entry.to)
        return [];
    if (typeof entry.at !== "string" || Number.isNaN(Date.parse(entry.at)))
        return [];
    return [
        {
            from: entry.from,
            to: entry.to,
            at: new Date(entry.at).toISOString(),
            public_key: (0, Protocol_1.isPublicKey)(entry.public_key) ? entry.public_key : null,
            proof: (0, exports.isEnvelope)(entry.proof) ? { payload: entry.proof.payload, signature: entry.proof.signature, key_id: entry.proof.key_id } : null,
            review: entry.review === "admin" ? "admin" : "proof",
        },
    ];
});
exports.cleanRegistryMoves = cleanRegistryMoves;
function moveAliases(moves) {
    const aliases = new Map();
    const ordered = [...moves].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
    for (const move of ordered) {
        if (move.from === move.to)
            continue;
        aliases.set(move.from, move.to);
        aliases.delete(move.to);
    }
    return aliases;
}
function resolveInstance(id, aliases) {
    let current = id;
    const seen = new Set([id]);
    for (let hop = 0; hop < exports.MAX_MOVE_HOPS; hop++) {
        const next = aliases.get(current);
        if (!next || seen.has(next))
            return current;
        seen.add(next);
        current = next;
    }
    return current;
}
const renamedHandle = (username, from, to) => (username.endsWith(`@${from}`) ? `${username.slice(0, -from.length - 1)}@${to}` : username);
exports.renamedHandle = renamedHandle;
const renameCanonical = (value, from, to) => {
    const parsed = (0, Protocol_1.parseCanonicalId)(value);
    return parsed?.instance === from ? `@${parsed.id}@${to}` : value;
};
exports.renameCanonical = renameCanonical;
const CANONICAL_EXACT = /^@\d{1,20}@[a-z0-9.\-:[\]]{1,260}$/;
const CANONICAL_MENTION = /<(@!?|@&|#|a?:[A-Za-z0-9_~]{1,64}:)(@\d{1,20}@[a-z0-9.\-:[\]]{1,260})>/g;
const SKIPPED_KEYS = new Set(["encrypted", "meowcord_authorship", "e2ee", "fingerprint"]);
function mapCanonicals(value, map, depth = 0) {
    const rename = (text) => {
        if (CANONICAL_EXACT.test(text)) {
            const parsed = (0, Protocol_1.parseCanonicalId)(text);
            const next = parsed ? map(parsed.instance) : null;
            return parsed && next && next !== parsed.instance ? `@${parsed.id}@${next}` : text;
        }
        if (!text.includes("<"))
            return text;
        return text.replace(CANONICAL_MENTION, (whole, prefix, canonical) => {
            const parsed = (0, Protocol_1.parseCanonicalId)(canonical);
            const next = parsed ? map(parsed.instance) : null;
            return parsed && next && next !== parsed.instance ? `<${prefix}@${parsed.id}@${next}>` : whole;
        });
    };
    const visit = (node, level) => {
        if (level > 64)
            return node;
        if (typeof node === "string")
            return rename(node);
        if (Array.isArray(node))
            return node.map((entry) => visit(entry, level + 1));
        if (!isObject(node))
            return node;
        const out = {};
        for (const [key, child] of Object.entries(node)) {
            if (SKIPPED_KEYS.has(key)) {
                out[key] = child;
                continue;
            }
            const renamedKey = CANONICAL_EXACT.test(key) ? rename(key) : key;
            out[renamedKey] = visit(child, level + 1);
        }
        return out;
    };
    return visit(value, depth);
}
const cleanPreviousIds = (value, ownId) => [...new Set((Array.isArray(value) ? value : []).filter((id) => typeof id === "string").map((id) => id.trim().toLowerCase()))]
    .filter((id) => (0, Protocol_1.isInstanceId)(id) && id !== ownId)
    .slice(0, exports.MAX_PREVIOUS_IDS);
exports.cleanPreviousIds = cleanPreviousIds;
function moveRefusal(move, context) {
    if (move.from === move.to)
        return { code: "same", detail: "The move names the same id twice." };
    if (move.from === context.ownId)
        return { code: "own_source", detail: `${move.from} is this instance, and it hasn't moved.` };
    if (move.to === context.ownId && !context.previousIds.includes(move.from))
        return { code: "own_target", detail: `The move names this instance, ${move.to}, as the new id of ${move.from}.` };
    if (context.listedFrom)
        return { code: "still_listed", detail: `The registry still lists ${move.from} as an instance of its own.` };
    if (context.targetKey && context.newKey && context.targetKey !== context.newKey)
        return { code: "taken", detail: `${move.to} belongs to an instance with another key.` };
    return null;
}
//# sourceMappingURL=Moves.js.map