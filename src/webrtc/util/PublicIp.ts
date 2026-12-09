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

export const isPublicIPv4 = (value: string) => {
    const parts = value.split(".").map(Number);
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
    return !(
        parts[0] === 0 ||
        parts[0] === 10 ||
        parts[0] === 127 ||
        parts[0] >= 224 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168) ||
        (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127)
    );
};

const isUnusableAddress = (host: string) => {
    const value = host.trim().toLowerCase();
    if (!value || value === "localhost" || value === "::" || value === "::1" || value.includes(":")) return true;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(value)) return !isPublicIPv4(value);
    return false;
};

const resolvedHosts = new Map<string, string>();

/**
 * The address a remote client can use for the voice endpoint.
 * A configured public address wins. Otherwise use the host the client
 * connected with, so READY never sends a loopback or private address.
 * A host name is resolved to IPv4 because the client expects an address.
 */
export const publicAddress = async (configured: string, host?: string, resolve = resolvePublicIp) => {
    if (!isUnusableAddress(configured)) return configured;
    const first = host?.split(",")[0]?.trim();
    if (!first) return configured;
    const withoutPort = first.startsWith("[") ? first.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1") : first.replace(/:\d+$/, "");
    if (isUnusableAddress(withoutPort)) return configured;
    const cached = resolvedHosts.get(withoutPort);
    if (cached) return cached;
    try {
        const address = await resolve(withoutPort, 2000);
        if (!isUnusableAddress(address)) {
            resolvedHosts.set(withoutPort, address);
            return address;
        }
    } catch {
        // The client can resolve the host name itself.
    }
    return withoutPort;
};
