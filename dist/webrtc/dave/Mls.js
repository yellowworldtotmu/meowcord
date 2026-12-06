"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExternalSender = exports.keyPackageRef = exports.readCommitMessage = exports.parseKeyPackageMessage = exports.readKeyPackage = exports.ProposalType = exports.ContentType = exports.SenderType = exports.WireFormat = exports.CIPHERSUITE_P256_AES128GCM_SHA256_P256 = exports.MLS_VERSION_10 = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const Tls_1 = require("./Tls");
exports.MLS_VERSION_10 = 1;
exports.CIPHERSUITE_P256_AES128GCM_SHA256_P256 = 2;
var WireFormat;
(function (WireFormat) {
    WireFormat[WireFormat["PublicMessage"] = 1] = "PublicMessage";
    WireFormat[WireFormat["PrivateMessage"] = 2] = "PrivateMessage";
    WireFormat[WireFormat["Welcome"] = 3] = "Welcome";
    WireFormat[WireFormat["GroupInfo"] = 4] = "GroupInfo";
    WireFormat[WireFormat["KeyPackage"] = 5] = "KeyPackage";
})(WireFormat || (exports.WireFormat = WireFormat = {}));
var SenderType;
(function (SenderType) {
    SenderType[SenderType["Member"] = 1] = "Member";
    SenderType[SenderType["External"] = 2] = "External";
    SenderType[SenderType["NewMemberProposal"] = 3] = "NewMemberProposal";
    SenderType[SenderType["NewMemberCommit"] = 4] = "NewMemberCommit";
})(SenderType || (exports.SenderType = SenderType = {}));
var ContentType;
(function (ContentType) {
    ContentType[ContentType["Application"] = 1] = "Application";
    ContentType[ContentType["Proposal"] = 2] = "Proposal";
    ContentType[ContentType["Commit"] = 3] = "Commit";
})(ContentType || (exports.ContentType = ContentType = {}));
var ProposalType;
(function (ProposalType) {
    ProposalType[ProposalType["Add"] = 1] = "Add";
    ProposalType[ProposalType["Update"] = 2] = "Update";
    ProposalType[ProposalType["Remove"] = 3] = "Remove";
})(ProposalType || (exports.ProposalType = ProposalType = {}));
const readCredential = (reader) => {
    const type = reader.u16();
    if (type !== 1)
        throw new Error(`Unsupported MLS credential type ${type}`);
    return reader.opaque();
};
const readLeafNode = (reader) => {
    reader.opaque();
    const signatureKey = reader.opaque();
    const identity = readCredential(reader);
    for (let i = 0; i < 5; i++)
        reader.opaque();
    const source = reader.u8();
    if (source === 1)
        reader.bytes(16);
    else if (source === 3)
        reader.opaque();
    else if (source !== 2)
        throw new Error(`Invalid leaf node source ${source}`);
    reader.opaque();
    reader.opaque();
    return { signatureKey, identity };
};
const readKeyPackage = (reader) => {
    const start = reader.offset;
    const version = reader.u16();
    if (version !== exports.MLS_VERSION_10)
        throw new Error(`Unsupported MLS version ${version}`);
    const cipherSuite = reader.u16();
    reader.opaque();
    const { signatureKey, identity } = readLeafNode(reader);
    reader.opaque();
    reader.opaque();
    return { raw: Buffer.from(reader.since(start)), cipherSuite, identity, signatureKey };
};
exports.readKeyPackage = readKeyPackage;
const parseKeyPackageMessage = (data) => {
    const reader = new Tls_1.TlsReader(data);
    if (data.readUInt16BE(0) === exports.MLS_VERSION_10 && data.readUInt16BE(2) === WireFormat.KeyPackage)
        reader.bytes(4);
    return (0, exports.readKeyPackage)(reader);
};
exports.parseKeyPackageMessage = parseKeyPackageMessage;
const readProposalOrRef = (reader) => {
    const type = reader.u8();
    if (type === 2)
        return { ref: Buffer.from(reader.opaque()) };
    if (type !== 1)
        throw new Error(`Invalid ProposalOrRef type ${type}`);
    const proposalType = reader.u16();
    if (proposalType === ProposalType.Add)
        (0, exports.readKeyPackage)(reader);
    else if (proposalType === ProposalType.Remove)
        reader.u32();
    else
        throw new Error(`Unsupported inline proposal type ${proposalType}`);
    return { inline: proposalType };
};
const readCommitMessage = (reader) => {
    const start = reader.offset;
    const version = reader.u16();
    const wireFormat = reader.u16();
    if (version !== exports.MLS_VERSION_10 || wireFormat !== WireFormat.PublicMessage)
        throw new Error("Commit must be an MLS 1.0 PublicMessage");
    const groupId = Buffer.from(reader.opaque());
    const epoch = reader.u64();
    const senderType = reader.u8();
    const senderIndex = senderType === SenderType.Member || senderType === SenderType.External ? reader.u32() : -1;
    reader.opaque();
    const contentType = reader.u8();
    if (contentType !== ContentType.Commit)
        throw new Error(`Expected a commit, got content type ${contentType}`);
    const proposals = reader.vector(readProposalOrRef);
    if (reader.u8() === 1) {
        readLeafNode(reader);
        reader.opaque();
    }
    reader.opaque();
    reader.opaque();
    if (senderType === SenderType.Member)
        reader.opaque();
    return {
        raw: Buffer.from(reader.since(start)),
        groupId,
        epoch,
        senderType,
        senderIndex,
        proposalRefs: proposals.flatMap((p) => (p.ref ? [p.ref] : [])),
        inlineProposals: proposals.filter((p) => p.inline).length,
    };
};
exports.readCommitMessage = readCommitMessage;
const refHash = (label, value) => node_crypto_1.default
    .createHash("sha256")
    .update(Buffer.concat([Tls_1.tls.opaque(label), Tls_1.tls.opaque(value)]))
    .digest();
const keyPackageRef = (keyPackage) => refHash("MLS 1.0 KeyPackage Reference", keyPackage);
exports.keyPackageRef = keyPackageRef;
class ExternalSender {
    privateKey;
    publicKey;
    identity = Buffer.from("spacebar-voice-gateway");
    constructor() {
        const { privateKey, publicKey } = node_crypto_1.default.generateKeyPairSync("ec", {
            namedCurve: "prime256v1",
        });
        const jwk = publicKey.export({ format: "jwk" });
        this.privateKey = privateKey;
        this.publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
    }
    get package() {
        return Buffer.concat([Tls_1.tls.opaque(this.publicKey), Tls_1.tls.u16(1), Tls_1.tls.opaque(this.identity)]);
    }
    sign(label, content) {
        return node_crypto_1.default.sign("sha256", Buffer.concat([Tls_1.tls.opaque(`MLS 1.0 ${label}`), Tls_1.tls.opaque(content)]), this.privateKey);
    }
    proposal(groupId, epoch, proposal) {
        const content = Buffer.concat([
            Tls_1.tls.opaque(groupId),
            Tls_1.tls.u64(epoch),
            Tls_1.tls.u8(SenderType.External),
            Tls_1.tls.u32(0),
            Tls_1.tls.opaque(Buffer.alloc(0)),
            Tls_1.tls.u8(ContentType.Proposal),
            proposal,
        ]);
        const wireFormat = Tls_1.tls.u16(WireFormat.PublicMessage);
        const auth = Tls_1.tls.opaque(this.sign("FramedContentTBS", Buffer.concat([Tls_1.tls.u16(exports.MLS_VERSION_10), wireFormat, content])));
        return {
            message: Buffer.concat([Tls_1.tls.u16(exports.MLS_VERSION_10), wireFormat, content, auth]),
            ref: refHash("MLS 1.0 Proposal Reference", Buffer.concat([wireFormat, content, auth])),
        };
    }
    add(groupId, epoch, keyPackage) {
        return this.proposal(groupId, epoch, Buffer.concat([Tls_1.tls.u16(ProposalType.Add), keyPackage]));
    }
    remove(groupId, epoch, leafIndex) {
        return this.proposal(groupId, epoch, Buffer.concat([Tls_1.tls.u16(ProposalType.Remove), Tls_1.tls.u32(leafIndex)]));
    }
}
exports.ExternalSender = ExternalSender;
//# sourceMappingURL=Mls.js.map