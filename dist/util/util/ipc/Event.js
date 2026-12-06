"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildCacheEventId = exports.events = void 0;
exports.emitEvent = emitEvent;
exports.useEventWriter = useEventWriter;
exports.onEmitEvent = onEmitEvent;
exports.initEvent = initEvent;
exports.listenEvent = listenEvent;
const tslib_1 = require("tslib");
const node_events_1 = tslib_1.__importDefault(require("node:events"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const picocolors_1 = require("picocolors");
const Config_1 = require("../Config");
const RabbitMQ_1 = require("./RabbitMQ");
const UnixSocketWriter_1 = require("./writer/UnixSocketWriter");
const UnixSocketListener_1 = require("./listener/UnixSocketListener");
const RabbitMqSingleListener_1 = require("./listener/RabbitMqSingleListener");
const RabbitMqSingleWriter_1 = require("./writer/RabbitMqSingleWriter");
const EventWork_1 = require("./EventWork");
const BackgroundWork_1 = require("./BackgroundWork");
const eventWork = new EventWork_1.EventWork();
exports.events = new node_events_1.default();
const emitHooks = [];
let listener = null;
let writer = null;
exports.GuildCacheEventId = "sb-guild-cache";
const guildCacheEvents = new Set([
    "CHANNEL_CREATE",
    "CHANNEL_UPDATE",
    "CHANNEL_DELETE",
    "GUILD_DELETE",
    "GUILD_ROLE_CREATE",
    "GUILD_ROLE_UPDATE",
    "GUILD_ROLE_DELETE",
    "GUILD_EMOJIS_UPDATE",
    "GUILD_STICKERS_UPDATE",
    "VOICE_CHANNEL_STATUS_UPDATE",
]);
async function transmit(id, payload) {
    if (writer) {
        await writer.emit(payload);
    }
    else if (process.env.EVENT_TRANSMISSION === "process") {
        process.send?.({ type: "event", event: payload, id });
    }
    else if (RabbitMQ_1.RabbitMQ.connection) {
        await RabbitMQ_1.RabbitMQ.publishEvent(id, payload);
    }
    else {
        exports.events.emit(id, payload);
    }
}
async function emitEvent(payload) {
    const id = (payload.guild_id || payload.channel_id || payload.user_id || payload.session_id);
    if (!id)
        return console.error("event doesn't contain any id", payload);
    await transmit(id, payload);
    for (const hook of emitHooks)
        eventWork.run(() => (0, BackgroundWork_1.trackBackground)(Promise.resolve(payload).then(hook)));
    const guild_id = guildCacheEvents.has(payload.event) ? (payload.guild_id ?? payload.data?.guild_id) : undefined;
    if (guild_id)
        await transmit(exports.GuildCacheEventId, {
            event: "SB_GUILD_CACHE_INVALIDATE",
            channel_id: exports.GuildCacheEventId,
            data: { guild_id },
        });
}
function useEventWriter(eventWriter) {
    writer = eventWriter;
}
function onEmitEvent(hook) {
    emitHooks.push(hook);
}
async function initEvent() {
    if (process.env.EVENT_TRANSMISSION === "rabbitmq-single") {
        if (!Config_1.Config.get().rabbitmq.host) {
            throw new Error("[Events] rabbitmq.host is not configured.");
        }
        if (!writer) {
            writer = new RabbitMqSingleWriter_1.RabbitMqSingleWriter(Config_1.Config.get().rabbitmq.host);
            await writer.init();
        }
    }
    else if (process.env.EVENT_TRANSMISSION === "unix" && process.env.EVENT_SOCKET_PATH) {
        if (!process.env.EVENT_SOCKET_PATH) {
            throw new Error("[Events] EVENT_SOCKET_PATH is not configured.");
        }
        if (!writer) {
            writer = new UnixSocketWriter_1.UnixSocketWriter(process.env.EVENT_SOCKET_PATH);
            await writer.init();
        }
    }
    else
        await RabbitMQ_1.RabbitMQ.init(); // does nothing if rabbitmq is not setup
    // Set up the spacebar event listener (used for config reload, etc.)
    const setupSpacebarListener = async () => {
        console.log("[Event] Setting up spacebar event listener");
        await listenEvent("spacebar", async (event) => {
            console.log("[Event] Received spacebar event:", event);
            if (event.event === "SB_RELOAD_CONFIG") {
                console.log("[Event] Reloading config due to RELOAD_CONFIG event");
                await Config_1.Config.init(true);
            }
        });
    };
    // Initial setup
    await setupSpacebarListener();
    // Re-establish listener on reconnection
    RabbitMQ_1.RabbitMQ.on("reconnected", async () => {
        console.log("[Event] RabbitMQ reconnected, re-establishing spacebar listener");
        await setupSpacebarListener();
    });
}
async function listenEvent(event, callback, opts) {
    if (process.env.EVENT_TRANSMISSION === "rabbitmq-single") {
        if (!Config_1.Config.get().rabbitmq.host) {
            throw new Error("[Events] rabbitmq.host is not configured.");
        }
        if (!listener) {
            listener = new RabbitMqSingleListener_1.RabbitMqSingleListener(Config_1.Config.get().rabbitmq.host);
            await listener.init();
        }
        return await listener.listen(event, callback);
    }
    else if (process.env.EVENT_TRANSMISSION === "unix") {
        if (!process.env.EVENT_SOCKET_PATH) {
            throw new Error("[Events] EVENT_SOCKET_PATH is not configured.");
        }
        if (!listener) {
            listener = new UnixSocketListener_1.UnixSocketListener(node_path_1.default.join(process.env.EVENT_SOCKET_PATH, `${process.pid}.sock`));
            await listener.init();
        }
        return await listener.listen(event, callback);
    }
    else if (process.env.EVENT_TRANSMISSION === "process") {
        let cancelled = false;
        const cancel = async () => {
            if (cancelled)
                return;
            cancelled = true;
            process.removeListener("message", listener);
            process.setMaxListeners(Math.max(0, process.getMaxListeners() - 1));
        };
        const listener = (message) => {
            const msg = message;
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            msg?.type === "event" && msg.id === event && eventWork.run(() => callback({ ...msg.event, cancel }));
        };
        // TODO: assert the type is correct?
        process.addListener("message", listener);
        process.setMaxListeners(process.getMaxListeners() + 1);
        return cancel;
    }
    else if (RabbitMQ_1.RabbitMQ.connection) {
        if (process.env.EVENT_TRANSMISSION !== "rabbitmq-legacy") {
            console.warn((0, picocolors_1.yellow)("[Events] Warning:"), "RabbitMQ replication without configuring EVENT_TRANSMISSION is deprecated.");
            console.warn((0, picocolors_1.yellow)("[Events] Warning:"), "Set EVENT_TRANSMISSION to 'rabbitmq-legacy' in environment variables to silence this warning.");
        }
        const rabbitMQChannel = await RabbitMQ_1.RabbitMQ.getSafeChannel();
        const channel = opts?.channel || rabbitMQChannel;
        if (!channel)
            throw new Error("[Events] An event was sent without an associated channel");
        return await (0, RabbitMQ_1.rabbitListen)(channel, event, callback, {
            acknowledge: opts?.acknowledge,
        });
    }
    else {
        const listener = (opts) => eventWork.run(() => callback({ ...opts, cancel }));
        let cancelled = false;
        const cancel = async () => {
            if (cancelled)
                return;
            cancelled = true;
            exports.events.removeListener(event, listener);
            exports.events.setMaxListeners(Math.max(0, exports.events.getMaxListeners() - 1));
        };
        exports.events.setMaxListeners(exports.events.getMaxListeners() + 1);
        exports.events.addListener(event, listener);
        return cancel;
    }
}
//# sourceMappingURL=Event.js.map