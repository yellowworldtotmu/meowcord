"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoteAuthConnection = RemoteAuthConnection;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const ws_1 = tslib_1.__importDefault(require("ws"));
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const util_1 = require("@spacebar/util");
const TIMEOUT = 150000;
const HEARTBEAT_INTERVAL = 41250;
const encrypt = (key, data) => node_crypto_1.default
    .publicEncrypt({ key: key.export({ format: "pem", type: "spki" }), padding: node_crypto_1.default.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, Buffer.from(data))
    .toString("base64");
function RemoteAuthConnection(socket, request) {
    const origin = request.headers.origin;
    if (origin && origin !== "null") {
        let host;
        try {
            host = new URL(origin).host;
        }
        catch {
            host = undefined;
        }
        if (host !== request.headers.host)
            return socket.close(4000, "Invalid origin");
    }
    let publicKey;
    let encodedKey;
    let nonce;
    let unlisten;
    let lastHeartbeat = Date.now();
    const send = (payload) => socket.readyState === ws_1.default.OPEN && socket.send(JSON.stringify(payload));
    const close = (code) => socket.readyState === ws_1.default.OPEN && socket.close(code);
    const timeout = setTimeout(() => close(4003), TIMEOUT);
    const heartbeatCheck = setInterval(() => Date.now() - lastHeartbeat > HEARTBEAT_INTERVAL * 2 + 5000 && close(4003), HEARTBEAT_INTERVAL);
    socket.on("close", () => {
        clearTimeout(timeout);
        clearInterval(heartbeatCheck);
        unlisten?.();
    });
    send({ op: "hello", timeout_ms: TIMEOUT, heartbeat_interval: HEARTBEAT_INTERVAL });
    socket.on("message", async (raw) => {
        let message;
        try {
            message = JSON.parse(raw.toString());
        }
        catch {
            return close(4001);
        }
        switch (message.op) {
            case "heartbeat":
                lastHeartbeat = Date.now();
                return send({ op: "heartbeat_ack" });
            case "init": {
                if (publicKey || typeof message.encoded_public_key !== "string")
                    return close(4001);
                try {
                    publicKey = node_crypto_1.default.createPublicKey({
                        key: Buffer.from(message.encoded_public_key, "base64"),
                        format: "der",
                        type: "spki",
                    });
                    if (publicKey.asymmetricKeyType !== "rsa")
                        throw new Error("not rsa");
                    encodedKey = message.encoded_public_key;
                    nonce = node_crypto_1.default.randomBytes(32);
                    return send({ op: "nonce_proof", encrypted_nonce: encrypt(publicKey, nonce) });
                }
                catch {
                    return close(4001);
                }
            }
            case "nonce_proof": {
                if (!publicKey || !nonce || !encodedKey || unlisten)
                    return close(4001);
                if (message.nonce !== nonce.toString("base64url"))
                    return close(4002);
                const fingerprint = node_crypto_1.default.createHash("sha256").update(Buffer.from(encodedKey, "base64")).digest("base64url");
                const key = publicKey;
                const pk = encodedKey;
                unlisten = await (0, util_1.listenEvent)(`remote-auth:${fingerprint}`, (event) => {
                    const data = event.data;
                    if (event.event === "REMOTE_AUTH_PENDING_TICKET" && data.user)
                        send({ op: "pending_ticket", encrypted_user_payload: encrypt(key, data.user) });
                    else if (event.event === "REMOTE_AUTH_PENDING_LOGIN" && data.user_id) {
                        const ticket = jsonwebtoken_1.default.sign({ typ: "ra_login", uid: data.user_id, pk }, util_1.JwtKeypairManager.keypair.privateKey, { algorithm: "ES512", expiresIn: 120 });
                        send({ op: "pending_login", ticket });
                        setTimeout(() => close(1000), 5000);
                    }
                    else if (event.event === "REMOTE_AUTH_CANCEL") {
                        send({ op: "cancel" });
                        close(1000);
                    }
                });
                return send({ op: "pending_remote_init", fingerprint });
            }
            default:
                return close(4001);
        }
    });
}
//# sourceMappingURL=RemoteAuth.js.map