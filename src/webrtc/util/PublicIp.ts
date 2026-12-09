import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

export const resolvePublicIp = async (host: string, timeoutMs = 15000) => {
    if (isIP(host)) return host;
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        try {
            return (await lookup(host, { family: 4 })).address;
        } catch (error) {
            if (Date.now() > deadline) throw error;
            await sleep(250);
        }
    }
};

const isUnusableAddress = (host: string) => {
    const value = host.trim().toLowerCase();
    return !value || value === "localhost" || value === "0.0.0.0" || value === "::" || value === "::1" || value.startsWith("127.");
};

/**
 * The address a remote client can use for the voice endpoint.
 * A configured public address wins. Otherwise use the host the client
 * connected with, so READY never sends a loopback address to a remote client.
 */
export const publicAddress = (configured: string, host?: string) => {
    if (!isUnusableAddress(configured)) return configured;
    const first = host?.split(",")[0]?.trim();
    if (!first) return configured;
    const withoutPort = first.startsWith("[") ? first.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1") : first.replace(/:\d+$/, "");
    if (isUnusableAddress(withoutPort) || withoutPort.includes(":")) return configured;
    return withoutPort;
};
