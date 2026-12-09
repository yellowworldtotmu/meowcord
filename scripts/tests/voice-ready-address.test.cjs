const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { publicAddress } = require("../../dist/webrtc/util/PublicIp");

const resolve = async () => "203.0.113.10";

function load(file, imports) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    vm.runInNewContext(source, {
        module,
        exports: module.exports,
        console: { log() {}, error() {} },
        BigInt,
        Date,
        Math,
        setTimeout,
        clearTimeout,
        require: (name) => {
            if (!(name in imports)) throw new Error(`unexpected import ${name}`);
            return imports[name];
        },
    });
    return module.exports;
}

async function readyFor({ configured, host }) {
    let ready;
    const client = { emitter: { once() {} }, initIncomingSSRCs() {}, moderate() {} };
    const { onIdentify } = load("src/webrtc/opcodes/Identify.ts", {
        typeorm: { IsNull: () => null, Not: (value) => value },
        "@spacebar/database": {
            VoiceState: {
                findOne: async () => ({
                    guild_id: "guild",
                    channel_id: "lobby",
                    user_id: "user",
                    session_id: "session",
                    token: "token",
                    mute: false,
                    deaf: false,
                    suppress: false,
                }),
            },
            Guild: { exists: async () => false },
            Channel: { findOne: async () => ({ id: "lobby", type: 2 }) },
            StreamSession: {},
            GoLiveStreams: {},
            Member: {},
            Recipient: {},
            User: {},
        },
        "@spacebar/gateway": { CLOSECODES: { Authentication_failed: 4004 } },
        "@spacebar/schemas": { ChannelType: { GUILD_STAGE_VOICE: 13 }, validateSchema: (_, data) => data },
        "@spacebar/util": { FederatedVoice: {}, getPermission: async () => ({ has: () => true }), listenEvent: async () => async () => {} },
        "@spacebar/webrtc": {
            generateSsrc: () => 1,
            mediaServer: { join: async () => client, port: 2000, ip: configured },
            Send: async (_, payload) => {
                ready = payload;
            },
            VoiceOPCodes: { READY: 2 },
            publicAddress: (configured, host) => publicAddress(configured, host, resolve),
        },
        "./Video": { subscribeToProducers: async () => {} },
        "./Speaking": { relaySpeaking: async () => {} },
        "../util/VoiceSessions": { VoiceSessions: { register: async () => {}, find: () => undefined, end: async () => {} } },
        "../util/DaveIdentity": { daveIdOf: async () => "1" },
    });
    const socket = { readyState: 1, close() {}, host };
    await onIdentify.call(socket, { op: 0, d: { server_id: "guild", user_id: "user", session_id: "session", token: "token" } });
    return ready.d;
}

test("READY sends the resolved public address when the configured address is loopback", async () => {
    assert.equal((await readyFor({ configured: "127.0.0.1", host: "ywcord.onrender.com" })).ip, "203.0.113.10");
});

test("READY drops the port from the public host", async () => {
    assert.equal((await readyFor({ configured: "127.0.0.1", host: "ywcord.onrender.com:443" })).ip, "203.0.113.10");
});

test("READY keeps a configured public address", async () => {
    assert.equal((await readyFor({ configured: "203.0.113.10", host: "ywcord.onrender.com" })).ip, "203.0.113.10");
});

test("READY rejects a private configured address", async () => {
    assert.equal((await readyFor({ configured: "10.0.0.5", host: "ywcord.onrender.com" })).ip, "203.0.113.10");
});

test("READY keeps loopback for a local host", async () => {
    assert.equal((await readyFor({ configured: "127.0.0.1", host: "localhost:3001" })).ip, "127.0.0.1");
    assert.equal((await readyFor({ configured: "127.0.0.1", host: "[::1]:3001" })).ip, "127.0.0.1");
    assert.equal((await readyFor({ configured: "127.0.0.1", host: undefined })).ip, "127.0.0.1");
});

test("READY rejects a private host", async () => {
    assert.equal((await readyFor({ configured: "127.0.0.1", host: "192.168.1.5" })).ip, "127.0.0.1");
});
