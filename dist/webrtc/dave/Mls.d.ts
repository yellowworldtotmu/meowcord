import crypto from "node:crypto";
import { TlsReader } from "./Tls";
export declare const MLS_VERSION_10 = 1;
export declare const CIPHERSUITE_P256_AES128GCM_SHA256_P256 = 2;
export declare enum WireFormat {
    PublicMessage = 1,
    PrivateMessage = 2,
    Welcome = 3,
    GroupInfo = 4,
    KeyPackage = 5
}
export declare enum SenderType {
    Member = 1,
    External = 2,
    NewMemberProposal = 3,
    NewMemberCommit = 4
}
export declare enum ContentType {
    Application = 1,
    Proposal = 2,
    Commit = 3
}
export declare enum ProposalType {
    Add = 1,
    Update = 2,
    Remove = 3
}
export interface KeyPackage {
    raw: Buffer;
    cipherSuite: number;
    identity: Buffer;
    signatureKey: Buffer;
}
export interface CommitMessage {
    raw: Buffer;
    groupId: Buffer;
    epoch: bigint;
    senderType: SenderType;
    senderIndex: number;
    proposalRefs: Buffer[];
    inlineProposals: number;
}
export declare const readKeyPackage: (reader: TlsReader) => KeyPackage;
export declare const parseKeyPackageMessage: (data: Buffer) => KeyPackage;
export declare const readCommitMessage: (reader: TlsReader) => CommitMessage;
export declare const keyPackageRef: (keyPackage: Buffer) => NonSharedBuffer;
export declare class ExternalSender {
    readonly privateKey: crypto.KeyObject;
    readonly publicKey: Buffer;
    readonly identity: Buffer<ArrayBuffer>;
    constructor();
    get package(): Buffer<ArrayBuffer>;
    private sign;
    proposal(groupId: Buffer, epoch: bigint, proposal: Buffer): {
        message: Buffer<ArrayBuffer>;
        ref: NonSharedBuffer;
    };
    add(groupId: Buffer, epoch: bigint, keyPackage: Buffer): {
        message: Buffer<ArrayBuffer>;
        ref: NonSharedBuffer;
    };
    remove(groupId: Buffer, epoch: bigint, leafIndex: number): {
        message: Buffer<ArrayBuffer>;
        ref: NonSharedBuffer;
    };
}
//# sourceMappingURL=Mls.d.ts.map