"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isLocallyDiscoverable = exports.RemoteDiscoveryIndex = exports.canonicalCreatedAt = exports.compareDiscoveryBy = exports.discoverySort = exports.DISCOVERY_SORTS = exports.compareDiscovery = exports.isRecentlyActive = exports.discoveryPrefixRange = exports.discoveryQuery = exports.sameDiscoveryTerms = exports.discoveryTerms = exports.discoveryCategoryIds = exports.discoveryKeywords = exports.discoveryCategoryTerm = exports.discoveryExactTerm = exports.discoveryWords = exports.DiscoveryTermWeight = exports.DISCOVERY_ACTIVE_WINDOW = exports.DISCOVERY_QUERY_LENGTH = exports.DISCOVERY_QUERY_WORDS = exports.DISCOVERY_MAX_TERMS = exports.DISCOVERY_TERM_LENGTH = exports.DISCOVERY_MAX_CATEGORIES = exports.DISCOVERY_KEYWORD_LENGTH = exports.DISCOVERY_MAX_KEYWORDS = void 0;
exports.DISCOVERY_MAX_KEYWORDS = 10;
exports.DISCOVERY_KEYWORD_LENGTH = 30;
exports.DISCOVERY_MAX_CATEGORIES = 5;
exports.DISCOVERY_TERM_LENGTH = 32;
exports.DISCOVERY_MAX_TERMS = 120;
exports.DISCOVERY_QUERY_WORDS = 6;
exports.DISCOVERY_QUERY_LENGTH = 100;
exports.DISCOVERY_ACTIVE_WINDOW = 30 * 24 * 60 * 60 * 1000;
exports.DiscoveryTermWeight = { exact: 4, name: 3, keyword: 2, description: 1, category: 0 };
const EXACT_PREFIX = "=";
const CATEGORY_PREFIX = "#";
const EXACT_LENGTH = 96;
const discoveryWords = (text) => {
    if (typeof text !== "string")
        return [];
    return text
        .normalize("NFKD")
        .replace(/\p{M}+/gu, "")
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean)
        .map((word) => [...word].slice(0, exports.DISCOVERY_TERM_LENGTH).join(""));
};
exports.discoveryWords = discoveryWords;
const discoveryExactTerm = (text) => {
    const words = (0, exports.discoveryWords)(text);
    return words.length ? `${EXACT_PREFIX}${[...words.join(" ")].slice(0, EXACT_LENGTH).join("")}` : null;
};
exports.discoveryExactTerm = discoveryExactTerm;
const discoveryCategoryTerm = (id) => `${CATEGORY_PREFIX}${id}`;
exports.discoveryCategoryTerm = discoveryCategoryTerm;
const discoveryKeywords = (raw) => {
    if (!Array.isArray(raw))
        return [];
    const seen = new Set();
    const keywords = [];
    for (const value of raw) {
        if (typeof value !== "string")
            continue;
        const keyword = [...value.trim().replace(/\s+/g, " ")].slice(0, exports.DISCOVERY_KEYWORD_LENGTH).join("");
        const key = keyword.toLowerCase();
        if (!keyword || seen.has(key))
            continue;
        seen.add(key);
        keywords.push(keyword);
        if (keywords.length === exports.DISCOVERY_MAX_KEYWORDS)
            break;
    }
    return keywords;
};
exports.discoveryKeywords = discoveryKeywords;
const discoveryCategoryIds = (raw) => {
    const values = Array.isArray(raw) ? raw : [raw];
    const ids = [];
    for (const value of values) {
        const id = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
        if (!Number.isInteger(id) || id < 0 || id > 32767 || ids.includes(id))
            continue;
        ids.push(id);
        if (ids.length === exports.DISCOVERY_MAX_CATEGORIES)
            break;
    }
    return ids;
};
exports.discoveryCategoryIds = discoveryCategoryIds;
const discoveryTerms = (document) => {
    const terms = new Map();
    const add = (term, weight) => {
        if ((terms.get(term) ?? -1) < weight)
            terms.set(term, weight);
    };
    const exact = (0, exports.discoveryExactTerm)(document.name);
    if (exact)
        add(exact, exports.DiscoveryTermWeight.exact);
    for (const word of (0, exports.discoveryWords)(document.name))
        add(word, exports.DiscoveryTermWeight.name);
    for (const word of (0, exports.discoveryKeywords)(document.keywords).flatMap(exports.discoveryWords))
        add(word, exports.DiscoveryTermWeight.keyword);
    for (const word of (0, exports.discoveryWords)((document.description ?? "").slice(0, 1000)))
        add(word, exports.DiscoveryTermWeight.description);
    const categories = (0, exports.discoveryCategoryIds)(document.category_ids ?? []).map(exports.discoveryCategoryTerm);
    const words = [...terms]
        .sort((a, b) => b[1] - a[1])
        .slice(0, exports.DISCOVERY_MAX_TERMS - categories.length)
        .map(([term, weight]) => ({ term, weight }));
    return [...words, ...categories.map((term) => ({ term, weight: exports.DiscoveryTermWeight.category }))];
};
exports.discoveryTerms = discoveryTerms;
const sameDiscoveryTerms = (a, b) => {
    if (a.length !== b.length)
        return false;
    const map = new Map(a.map((row) => [row.term, row.weight]));
    return b.every((row) => map.get(row.term) === row.weight);
};
exports.sameDiscoveryTerms = sameDiscoveryTerms;
const discoveryQuery = (raw) => {
    const text = typeof raw === "string" ? raw.slice(0, exports.DISCOVERY_QUERY_LENGTH) : "";
    const words = [...new Set((0, exports.discoveryWords)(text))].slice(0, exports.DISCOVERY_QUERY_WORDS);
    return { words, exact: words.length ? (0, exports.discoveryExactTerm)(text) : null };
};
exports.discoveryQuery = discoveryQuery;
const discoveryPrefixRange = (word) => {
    const points = [...word];
    const last = points.pop() ?? "";
    const next = (last.codePointAt(0) ?? 0) + 1;
    return [word, `${points.join("")}${String.fromCodePoint(next > 0x10ffff ? 0x10ffff : next)}`];
};
exports.discoveryPrefixRange = discoveryPrefixRange;
const isRecentlyActive = (activeAt, now = Date.now()) => activeAt != null && now - activeAt <= exports.DISCOVERY_ACTIVE_WINDOW;
exports.isRecentlyActive = isRecentlyActive;
const compareDiscovery = (now = Date.now()) => (a, b) => Number(b.exact) - Number(a.exact) ||
    (b.weight ?? 0) - (a.weight ?? 0) ||
    Number((0, exports.isRecentlyActive)(b.active_at, now)) - Number((0, exports.isRecentlyActive)(a.active_at, now)) ||
    b.member_count - a.member_count ||
    (b.active_at ?? 0) - (a.active_at ?? 0) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
exports.compareDiscovery = compareDiscovery;
exports.DISCOVERY_SORTS = ["relevance", "active", "members", "newest"];
const discoverySort = (raw) => (exports.DISCOVERY_SORTS.includes(raw) ? raw : "relevance");
exports.discoverySort = discoverySort;
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const compareDiscoveryBy = (sort, now = Date.now()) => {
    if (sort === "active")
        return (a, b) => Number((0, exports.isRecentlyActive)(b.active_at, now)) - Number((0, exports.isRecentlyActive)(a.active_at, now)) ||
            b.presence_count - a.presence_count ||
            (b.active_at ?? 0) - (a.active_at ?? 0) ||
            b.member_count - a.member_count ||
            byId(a, b);
    if (sort === "members")
        return (a, b) => b.member_count - a.member_count || b.presence_count - a.presence_count || byId(a, b);
    if (sort === "newest")
        return (a, b) => b.created_at - a.created_at || byId(a, b);
    return (0, exports.compareDiscovery)(now);
};
exports.compareDiscoveryBy = compareDiscoveryBy;
const canonicalCreatedAt = (canonical) => {
    const id = /^@(\d{1,20})@/.exec(canonical)?.[1];
    if (!id)
        return 0;
    try {
        return Number(BigInt(id) >> 22n) + 1420070400000;
    }
    catch {
        return 0;
    }
};
exports.canonicalCreatedAt = canonicalCreatedAt;
class RemoteDiscoveryIndex {
    entries;
    terms;
    postings;
    constructor(entries) {
        this.entries = entries;
        this.postings = new Map();
        entries.forEach((entry, index) => {
            for (const { term } of (0, exports.discoveryTerms)(entry)) {
                const list = this.postings.get(term);
                if (list)
                    list.push(index);
                else
                    this.postings.set(term, [index]);
            }
        });
        this.terms = [...this.postings.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    }
    lowerBound(value) {
        let low = 0;
        let high = this.terms.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (this.terms[middle] < value)
                low = middle + 1;
            else
                high = middle;
        }
        return low;
    }
    prefixMatches(word) {
        const [from, to] = (0, exports.discoveryPrefixRange)(word);
        const found = new Set();
        for (let index = this.lowerBound(from); index < this.terms.length && this.terms[index] < to; index++)
            for (const entry of this.postings.get(this.terms[index]) ?? [])
                found.add(entry);
        return found;
    }
    instanceCounts() {
        const counts = new Map();
        for (const entry of this.entries)
            if (entry.instance)
                counts.set(entry.instance, (counts.get(entry.instance) ?? 0) + 1);
        return counts;
    }
    search(options) {
        const query = (0, exports.discoveryQuery)(options.query);
        let matches = null;
        for (const word of query.words) {
            const found = this.prefixMatches(word);
            matches = matches ? new Set([...matches].filter((index) => found.has(index))) : found;
            if (!matches.size)
                break;
        }
        const categories = options.categoryIds ?? [];
        if (categories.length) {
            const inCategory = new Set(categories.flatMap((id) => this.postings.get((0, exports.discoveryCategoryTerm)(id)) ?? []));
            matches = new Set([...(matches ?? this.entries.keys())].filter((index) => inCategory.has(index)));
        }
        const narrowed = matches;
        const instanceCounts = (() => {
            if (!narrowed)
                return null;
            const counts = {};
            for (const index of narrowed) {
                const id = this.entries[index].instance;
                if (id)
                    counts[id] = (counts[id] ?? 0) + 1;
            }
            return counts;
        })();
        const instance = options.instance?.toLowerCase();
        if (instance)
            matches = new Set([...(matches ?? this.entries.keys())].filter((index) => this.entries[index].instance?.toLowerCase() === instance));
        const exact = new Set(query.exact ? (this.postings.get(query.exact) ?? []) : []);
        const ranked = [...(matches ?? this.entries.keys())]
            .map((index) => {
            const entry = this.entries[index];
            const active = entry.active_at ? Date.parse(entry.active_at) : Number.NaN;
            return {
                index,
                id: entry.id,
                exact: exact.has(index),
                member_count: entry.member_count,
                presence_count: entry.presence_count ?? 0,
                created_at: (0, exports.canonicalCreatedAt)(entry.id),
                active_at: Number.isNaN(active) ? null : active,
            };
        })
            .sort((0, exports.compareDiscoveryBy)(options.sort ?? "relevance", options.now));
        const offset = Math.max(0, options.offset ?? 0);
        const limit = Math.max(0, options.limit ?? ranked.length);
        return { total: ranked.length, entries: ranked.slice(offset, offset + limit).map((row) => this.entries[row.index]), instanceCounts };
    }
}
exports.RemoteDiscoveryIndex = RemoteDiscoveryIndex;
const isLocallyDiscoverable = (guild, showAllGuilds) => !guild.federated_instance && !guild.discovery_excluded && (showAllGuilds || guild.features.includes("DISCOVERABLE"));
exports.isLocallyDiscoverable = isLocallyDiscoverable;
//# sourceMappingURL=DiscoverySearch.js.map