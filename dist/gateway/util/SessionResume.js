"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFinalClose = exports.resumableSockets = exports.droppedThrough = exports.retainedDispatchBytes = exports.MAX_REPLAY_BYTES = exports.MAX_RESUME_BYTES = exports.MAX_RESUME_BUFFER = exports.REPLAY_BUFFER_SIZE = exports.RESUME_WINDOW_MS = void 0;
exports.notePayloadSize = notePayloadSize;
exports.releaseDispatchQueue = releaseDispatchQueue;
exports.boundedDispatchPush = boundedDispatchPush;
exports.releaseDispatchBuffers = releaseDispatchBuffers;
exports.resolveSocket = resolveSocket;
exports.rememberDispatch = rememberDispatch;
exports.holdForResume = holdForResume;
exports.bufferForResume = bufferForResume;
const ProcessLifecycle_1 = require("../../util/util/ProcessLifecycle");
const Config_1 = require("../../util/util/Config");
exports.RESUME_WINDOW_MS = 90_000;
exports.REPLAY_BUFFER_SIZE = 250;
exports.MAX_RESUME_BUFFER = 5000;
exports.MAX_RESUME_BYTES = 16 * 1024 * 1024;
exports.MAX_REPLAY_BYTES = 8 * 1024 * 1024;
const queueSizes = new WeakMap();
const payloadSizes = new WeakMap();
function notePayloadSize(payload, bytes) {
    payloadSizes.set(payload, bytes);
}
function payloadSize(payload) {
    let size = payloadSizes.get(payload);
    if (size === undefined) {
        size = new TextEncoder().encode(JSON.stringify(payload, (_, value) => (typeof value === "bigint" ? value.toString() : value))).byteLength;
        payloadSizes.set(payload, size);
    }
    return size;
}
const retainedQueues = new WeakMap();
const retainedByOwner = new Map();
const droppedSequences = new WeakMap();
let retainedTotal = 0;
const adjustRetained = (record, delta) => {
    record.bytes += delta;
    retainedTotal += delta;
    const next = (retainedByOwner.get(record.owner) ?? 0) + delta;
    if (next > 0)
        retainedByOwner.set(record.owner, next);
    else
        retainedByOwner.delete(record.owner);
};
const retainedCollector = new FinalizationRegistry((record) => adjustRetained(record, -record.bytes));
const retainedDispatchBytes = (owner) => (owner === undefined ? retainedTotal : (retainedByOwner.get(owner) ?? 0));
exports.retainedDispatchBytes = retainedDispatchBytes;
function releaseDispatchQueue(queue) {
    const record = queue && retainedQueues.get(queue);
    if (!record)
        return;
    adjustRetained(record, -record.bytes);
    retainedQueues.delete(queue);
    retainedCollector.unregister(record);
}
const droppedThrough = (queue) => (queue && droppedSequences.get(queue)) ?? -1;
exports.droppedThrough = droppedThrough;
const markDropped = (queue, payload) => {
    if (payload.s !== undefined && payload.s !== null)
        droppedSequences.set(queue, Math.max((0, exports.droppedThrough)(queue), payload.s));
};
function boundedDispatchPush(queue, payload, count, bytes, evict = false, owner) {
    const size = payloadSize(payload);
    let total = queueSizes.get(queue) ?? queue.reduce((sum, item) => sum + payloadSize(item), 0);
    let record = owner === undefined ? undefined : retainedQueues.get(queue);
    if (owner !== undefined && !record) {
        record = { owner, bytes: 0 };
        retainedQueues.set(queue, record);
        retainedCollector.register(queue, record, record);
        adjustRetained(record, total);
    }
    const { retainedDispatchBytes: instanceBudget, retainedDispatchBytesPerUser: userBudget } = Config_1.Config.get().limits.gateway;
    const overBudget = () => queue.length >= count || total + size > bytes || (!!record && (retainedTotal + size > instanceBudget || (retainedByOwner.get(record.owner) ?? 0) + size > userBudget));
    if (size > bytes) {
        if (evict)
            markDropped(queue, payload);
        return false;
    }
    if (evict)
        while (queue.length && overBudget()) {
            const dropped = queue.shift();
            const droppedSize = payloadSize(dropped);
            total -= droppedSize;
            if (record)
                adjustRetained(record, -droppedSize);
            markDropped(queue, dropped);
        }
    if (overBudget()) {
        if (evict)
            markDropped(queue, payload);
        queueSizes.set(queue, total);
        return false;
    }
    queue.push(payload);
    queueSizes.set(queue, total + size);
    if (record)
        adjustRetained(record, size);
    return true;
}
exports.resumableSockets = new Map();
const heldReleases = new WeakMap();
const activeReleases = new Set();
let stopping = false;
const cancelResumeWindow = (socket) => {
    clearTimeout(socket.resumeTimer);
    socket.resumeTimer = undefined;
    if (exports.resumableSockets.get(socket.session_id) === socket)
        exports.resumableSockets.delete(socket.session_id);
    releaseDispatchBuffers(socket);
};
function releaseDispatchBuffers(socket) {
    releaseDispatchQueue(socket.resumeBuffer);
    releaseDispatchQueue(socket.replayBuffer);
    socket.resumeBuffer = undefined;
    socket.replayBuffer = undefined;
}
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    stopping = true;
    for (const socket of exports.resumableSockets.values()) {
        cancelResumeWindow(socket);
        if (!socket.resumedBy)
            heldReleases.get(socket)?.();
    }
    await Promise.allSettled(activeReleases);
});
function resolveSocket(socket) {
    let current = socket;
    while (current.resumedBy)
        current = current.resumedBy;
    return current;
}
function rememberDispatch(socket, payload) {
    if (payload.op !== 0 || payload.s === undefined || payload.t === "READY")
        return;
    socket.replayBuffer ??= [];
    boundedDispatchPush(socket.replayBuffer, payload, exports.REPLAY_BUFFER_SIZE, exports.MAX_REPLAY_BYTES, true, socket.user_id ?? "");
}
const isFinalClose = (code) => code === 1000 || code === 1001;
exports.isFinalClose = isFinalClose;
function holdForResume(socket, cleanup, code) {
    let release = heldReleases.get(socket);
    if (!release) {
        let pending;
        release = () => {
            if (pending)
                return pending;
            const work = Promise.resolve()
                .then(cleanup)
                .catch((error) => console.error(`[Gateway/${socket.user_id}] listener cleanup failed`, error))
                .finally(() => activeReleases.delete(work));
            pending = work;
            activeReleases.add(work);
            return work;
        };
        heldReleases.set(socket, release);
    }
    clearTimeout(socket.resumeTimer);
    if (stopping || (0, exports.isFinalClose)(code) || !socket.user_id || !socket.session_id || socket.session_id.startsWith("TEMP_")) {
        cancelResumeWindow(socket);
        return release();
    }
    releaseDispatchQueue(socket.resumeBuffer);
    socket.resumeBuffer = [];
    exports.resumableSockets.set(socket.session_id, socket);
    socket.resumeTimer = setTimeout(() => {
        cancelResumeWindow(socket);
        if (!socket.resumedBy)
            return release();
    }, exports.RESUME_WINDOW_MS).unref();
}
function bufferForResume(socket, payload) {
    if (!socket.resumeBuffer)
        return false;
    if (!boundedDispatchPush(socket.resumeBuffer, payload, exports.MAX_RESUME_BUFFER, exports.MAX_RESUME_BYTES, false, socket.user_id ?? "")) {
        cancelResumeWindow(socket);
        heldReleases.get(socket)?.();
        return true;
    }
    return true;
}
//# sourceMappingURL=SessionResume.js.map