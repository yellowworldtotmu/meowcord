"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FederationKey = exports.FEDERATION_KEY_FILE = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_fs_1 = require("node:fs");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const Protocol_1 = require("./Protocol");
exports.FEDERATION_KEY_FILE = "federation.key";
class FederationKey {
    static #privateKey;
    static #publicKey;
    static #inMemory = false;
    static init(file = exports.FEDERATION_KEY_FILE) {
        if (this.#privateKey)
            return;
        let privateKey;
        if ((0, node_fs_1.existsSync)(file)) {
            privateKey = node_crypto_1.default.createPrivateKey((0, node_fs_1.readFileSync)(file));
            if (privateKey.asymmetricKeyType !== "ed25519")
                throw new Error(`${node_path_1.default.resolve(file)} is not an Ed25519 private key`);
        }
        else {
            console.log("[Federation] Generating the instance key:", node_path_1.default.resolve(file));
            privateKey = node_crypto_1.default.generateKeyPairSync("ed25519").privateKey;
            (0, node_fs_1.writeFileSync)(file, privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600, flag: "wx" });
        }
        this.#privateKey = privateKey;
        this.#publicKey = node_crypto_1.default.createPublicKey(privateKey);
    }
    static load(pem) {
        const privateKey = node_crypto_1.default.createPrivateKey(pem);
        if (privateKey.asymmetricKeyType !== "ed25519")
            throw new Error("The federation key is not an Ed25519 private key");
        this.#privateKey = privateKey;
        this.#publicKey = node_crypto_1.default.createPublicKey(privateKey);
        this.#inMemory = true;
    }
    static restore(file = exports.FEDERATION_KEY_FILE) {
        if (!this.#privateKey || this.#inMemory || (0, node_fs_1.existsSync)(file))
            return;
        console.log("[Federation] The instance key file disappeared, saving it again");
        (0, node_fs_1.writeFileSync)(file, this.#privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600, flag: "wx" });
    }
    static get privateKey() {
        if (!this.#privateKey)
            throw new Error("FederationKey used before init");
        return this.#privateKey;
    }
    static get publicKey() {
        if (!this.#publicKey)
            throw new Error("FederationKey used before init");
        return (0, Protocol_1.rawPublicKey)(this.#publicKey);
    }
    static get ready() {
        return !!this.#privateKey;
    }
}
exports.FederationKey = FederationKey;
//# sourceMappingURL=FederationKey.js.map