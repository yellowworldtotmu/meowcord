import { existsSync } from "node:fs";
import { join } from "node:path";
import type { SignalingDelegate } from "@spacebarchat/spacebar-webrtc-types";
import { green, red } from "picocolors";
import { PionMediaServer } from "../pion/PionMediaServer";

export let mediaServer: SignalingDelegate;

export const WRTC_PUBLIC_IP = process.env.WRTC_PUBLIC_IP ?? "127.0.0.1";
export const WRTC_PORT_MIN = process.env.WRTC_PORT_MIN ? parseInt(process.env.WRTC_PORT_MIN) : 2000;
export const WRTC_PORT_MAX = process.env.WRTC_PORT_MAX ? parseInt(process.env.WRTC_PORT_MAX) : 65000;

const selectedWrtcLibrary = process.env.WRTC_LIBRARY;

// could not find a way to hide stack trace from base Error object
class NoConfiguredLibraryError implements Error {
    name: string;
    message: string;
    stack?: string | undefined;
    cause?: unknown;

    constructor(message: string) {
        this.name = "NoConfiguredLibraryError";
        this.message = message;
    }
}

type TurnCredentials = { urls: string[]; username: string; credential: string };
type IceServerEntry = { urls?: string[] | string; username?: string; credential?: string };
type XirsysTurnResponse = { s?: string; v?: unknown };

function selectTurnUrls(urls: string[]): string[] {
    const rank = (url: string) => {
        if (/:53(?:\?|$)/.test(url)) return 100;
        if (/^turn:/.test(url) && /transport=udp/.test(url) && /:443(?:\?|$)/.test(url)) return 0;
        if (/^turn:/.test(url) && /transport=udp/.test(url) && /:3478(?:\?|$)/.test(url)) return 1;
        if (/^turns:/.test(url) && /:443(?:\?|$)/.test(url)) return 2;
        if (/^turn:/.test(url) && /transport=tcp/.test(url) && /:443(?:\?|$)/.test(url)) return 3;
        if (/^turn:/.test(url) && /transport=udp/.test(url)) return 4;
        return 5;
    };
    return urls
        .filter((url) => url.startsWith("turn") && !/:53(?:\?|$)/.test(url))
        .sort((a, b) => rank(a) - rank(b))
        .slice(0, 3);
}

function firstTurnServer(entries: IceServerEntry[]): TurnCredentials | null {
    const server = entries.find((entry) => {
        const urls = Array.isArray(entry.urls) ? entry.urls : entry.urls ? [entry.urls] : [];
        return !!entry.username && !!entry.credential && urls.some((url) => url.startsWith("turn"));
    });
    if (!server?.username || !server.credential) return null;
    const urls = Array.isArray(server.urls) ? server.urls : server.urls ? [server.urls] : [];
    const turnUrls = selectTurnUrls(urls);
    if (turnUrls.length === 0) return null;
    return { urls: turnUrls, username: server.username, credential: server.credential };
}

function xirsysErrorReason(payload: XirsysTurnResponse): string {
    const value = payload.v;
    if (typeof value === "string") return value.replace(/\s+/g, " ").slice(0, 300);
    if (value && typeof value === "object") {
        const message = (value as { message?: unknown }).message;
        if (typeof message === "string") return message.replace(/\s+/g, " ").slice(0, 300);
    }
    return "";
}

async function cloudflareTurnCredentials(): Promise<TurnCredentials | null> {
    const keyId = process.env.TURN_KEY_ID?.trim();
    const apiToken = process.env.TURN_KEY_API_TOKEN?.trim();
    if (!keyId && !apiToken) return null;
    if (!keyId || !apiToken) throw new Error("TURN_KEY_ID and TURN_KEY_API_TOKEN must be set together");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`, {
            method: "POST",
            headers: {
                authorization: `Bearer ${apiToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({ ttl: 86400 }),
            signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Cloudflare TURN returned HTTP ${response.status}`);
        const payload = (await response.json()) as { iceServers?: IceServerEntry | IceServerEntry[] };
        const entries = Array.isArray(payload.iceServers) ? payload.iceServers : payload.iceServers ? [payload.iceServers] : [];
        const turn = firstTurnServer(entries);
        if (!turn) throw new Error("Cloudflare TURN returned no TURN server");
        return turn;
    } finally {
        clearTimeout(timeout);
    }
}

async function xirsysTurnCredentials(): Promise<TurnCredentials | null> {
    const ident = process.env.XIRSYS_IDENT?.trim();
    const secret = process.env.XIRSYS_SECRET?.trim();
    const channel = process.env.XIRSYS_CHANNEL?.trim();
    if (!ident && !secret && !channel) return null;
    if (!ident || !secret || !channel) throw new Error("XIRSYS_IDENT, XIRSYS_SECRET and XIRSYS_CHANNEL must be set together");

    const baseUrl = (process.env.XIRSYS_URL?.trim() || "https://global.xirsys.net").replace(/\/+$/, "");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`${baseUrl}/_turn/${encodeURIComponent(channel)}?webrtc=1&expire=21600`, {
            method: "PUT",
            headers: {
                authorization: `Basic ${Buffer.from(`${ident}:${secret}`).toString("base64")}`,
                "content-type": "application/json",
            },
            body: "{}",
            signal: controller.signal,
        });
        const body = await response.text();
        let payload: XirsysTurnResponse;
        try {
            payload = JSON.parse(body) as XirsysTurnResponse;
        } catch {
            throw new Error(`Xirsys TURN returned HTTP ${response.status} with a non-JSON body: ${body.slice(0, 200).replace(/\s+/g, " ")}`);
        }
        if (!response.ok || (payload.s && payload.s !== "ok")) {
            const reason = xirsysErrorReason(payload);
            throw new Error(`Xirsys TURN failed for channel "${channel}" (HTTP ${response.status})${reason ? `: ${reason}` : ": no reason given"}`);
        }
        const value = payload.v;
        const raw = (value as { iceServers?: IceServerEntry | IceServerEntry[] } | undefined)?.iceServers;
        const entries = Array.isArray(raw) ? raw : raw ? [raw] : [];
        const turn = firstTurnServer(entries);
        if (!turn) throw new Error("Xirsys TURN returned no TURN server");
        return turn;
    } finally {
        clearTimeout(timeout);
    }
}

export const loadWebRtcLibrary = async () => {
    try {
        const staticTurn = !!process.env.TURN_CLIENT_URLS;
        if (staticTurn && (!process.env.TURN_CLIENT_USERNAME || !process.env.TURN_CLIENT_CREDENTIAL))
            throw new NoConfiguredLibraryError("TURN_CLIENT_URLS needs TURN_CLIENT_USERNAME and TURN_CLIENT_CREDENTIAL");

        const xirsysTurn = staticTurn ? null : await xirsysTurnCredentials();
        const cloudflareTurn = staticTurn || xirsysTurn ? null : await cloudflareTurnCredentials();
        const turn = xirsysTurn ?? cloudflareTurn;
        if (turn) {
            process.env.TURN_CLIENT_URLS = turn.urls.join(",");
            process.env.TURN_CLIENT_USERNAME = turn.username;
            process.env.TURN_CLIENT_CREDENTIAL = turn.credential;
        }
        const turnReady = staticTurn || !!turn;
        const fetchTurn = staticTurn ? null : xirsysTurn ? xirsysTurnCredentials : cloudflareTurn ? cloudflareTurnCredentials : null;

        const bundledPion = join(process.cwd(), "extra", "pion-sfu", "pion-sfu");
        const pionBin = process.env.PION_SFU_BIN ?? (turnReady && existsSync(bundledPion) ? bundledPion : undefined);

        if ((!selectedWrtcLibrary || selectedWrtcLibrary === "pion") && (pionBin || process.env.PION_SFU_IPC)) {
            if (pionBin) process.env.PION_SFU_BIN = pionBin;
            if (!process.env.WRTC_PUBLIC_IP) process.env.WRTC_PUBLIC_IP = "127.0.0.1";
            mediaServer = new PionMediaServer();
            console.log(`[WebRTC] ${green(`Using built-in pion SFU bridge${turnReady ? " over TURN relay" : ""}`)}`);
            if (fetchTurn) {
                const refreshTurn = fetchTurn;
                const refreshIntervalMs = xirsysTurn ? 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
                const refresh = setInterval(async () => {
                    try {
                        const next = await refreshTurn();
                        if (!next) return;
                        process.env.TURN_CLIENT_URLS = next.urls.join(",");
                        process.env.TURN_CLIENT_USERNAME = next.username;
                        process.env.TURN_CLIENT_CREDENTIAL = next.credential;
                        if (mediaServer instanceof PionMediaServer) mediaServer.updateTurnServers([next]);
                    } catch (error) {
                        console.error(`[WebRTC] TURN credential refresh failed: ${(error as Error).message}`);
                    }
                }, refreshIntervalMs);
                refresh.unref?.();
            }
            return;
        }
        if (!selectedWrtcLibrary)
            throw new NoConfiguredLibraryError(
                turnReady
                    ? "Bundled pion SFU is missing; the SFU build did not run"
                    : "Voice needs XIRSYS_IDENT/XIRSYS_SECRET/XIRSYS_CHANNEL, TURN_KEY_ID/TURN_KEY_API_TOKEN, or PION_SFU_BIN / PION_SFU_IPC",
            );

        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        mediaServer = new // @ts-ignore
        (await import(selectedWrtcLibrary)).default();

        console.log(`[WebRTC] ${green(`Succesfully loaded ${selectedWrtcLibrary}`)}`);
        return Promise.resolve();
    } catch (error) {
        const target = selectedWrtcLibrary ?? "built-in pion SFU";
        console.log(`[WebRTC] ${red(`Failed to start voice with ${target}: ${error instanceof NoConfiguredLibraryError ? error.message : (error as Error).message}`)}`);

        return Promise.reject();
    }
};

const MAX_INT32BIT = 2 ** 32;

let count = 1;
export const generateSsrc = () => {
    count++;
    if (count >= MAX_INT32BIT) count = 1;

    return count;
};
