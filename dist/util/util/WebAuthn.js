"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebAuthn = void 0;
exports.generateWebAuthnTicket = generateWebAuthnTicket;
exports.verifyWebAuthnToken = verifyWebAuthnToken;
const tslib_1 = require("tslib");
const fido2_lib_1 = require("fido2-lib");
const jsonwebtoken_1 = tslib_1.__importDefault(require("jsonwebtoken"));
const Token_1 = require("./Token");
const jwtSignOptions = {
    algorithm: "ES512",
    expiresIn: "5m",
};
const jwtVerifyOptions = {
    algorithms: ["ES512"],
};
exports.WebAuthn = {
    fido2: null,
    init: function () {
        this.fido2 = new fido2_lib_1.Fido2Lib({
            challengeSize: 128,
        });
    },
};
async function generateWebAuthnTicket(challenge) {
    return new Promise((res, rej) => {
        jsonwebtoken_1.default.sign({ challenge }, Token_1.JwtKeypairManager.keypair.privateKey, jwtSignOptions, (err, token) => {
            if (err || !token)
                return rej(err || "no token");
            return res(token);
        });
    });
}
async function verifyWebAuthnToken(token) {
    return new Promise((res, rej) => {
        jsonwebtoken_1.default.verify(token, Token_1.JwtKeypairManager.keypair.publicKey, jwtVerifyOptions, (err, decoded) => {
            if (err)
                return rej(err);
            return res(decoded);
        });
    });
}
//# sourceMappingURL=WebAuthn.js.map