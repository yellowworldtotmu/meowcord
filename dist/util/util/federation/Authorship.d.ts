import { KeyObject } from "node:crypto";
type Raw = Record<string, unknown>;
export declare const AUTHORSHIP_VERSION = 1;
export declare const AUTHORSHIP_FIELD = "meowcord_authorship";
export declare const AUTHORSHIP_STATE_FIELD = "meowcord_authorship_state";
export declare const AUTHORSHIP_HEADER = "x-meowcord-authorship";
export declare const AUTHORSHIP_WINDOW: number;
export declare const AUTHORSHIP_TOKEN_LIMIT: number;
export declare const SNOWFLAKE_EPOCH = 1420070400000;
export declare const UNVERIFIED_AUTHOR_ID = "1000000000000001";
export type AuthorshipState = "verified" | "unverified";
export interface AuthoredAttachment {
    filename: string;
    description: string | null;
    size: number | null;
    sha256: string | null;
}
export interface AuthorshipStatement {
    type: "message_authorship";
    v: number;
    author: string;
    channel: string;
    thread: boolean;
    message: string | null;
    nonce: string | null;
    at: string;
    content: string;
    attachments: AuthoredAttachment[];
}
export declare const HOST_MESSAGE_TYPES: Set<number>;
export declare const authoredText: (value: unknown) => string;
export declare const attachmentName: (value: unknown) => string;
export declare const snowflakeTime: (id: unknown) => number | null;
export declare const canonicalJson: (value: unknown) => string;
export declare const authoredContent: (message: Raw) => {
    content: string;
    embeds: {
        title: string | null;
        description: string | null;
        url: string | null;
        author: string | null;
        footer: string | null;
        fields: (string | null)[][];
    }[];
    stickers: string[];
    reference: {
        message_id: string;
        type: number;
    } | null;
    poll: {
        question: string;
        answers: string[];
        multiselect: boolean;
    } | null;
};
export declare const contentDigest: (message: Raw) => string;
export declare const messageAttachments: (message: Raw) => {
    id: string | null;
    filename: string;
    description: string | null;
    size: number | null;
}[];
export declare const attachmentsMatch: (signed: AuthoredAttachment[], message: Raw) => {
    attachment: ({
        id: string | null;
        filename: string;
        description: string | null;
        size: number | null;
    }[])[number];
    signed: AuthoredAttachment;
}[] | null;
export declare const encodeAuthorship: (statement: AuthorshipStatement, privateKey: KeyObject) => string;
export declare const signAuthorship: (input: {
    author: string;
    channel: string;
    thread?: boolean;
    message?: string | null;
    nonce?: string | null;
    attachments?: AuthoredAttachment[];
    at?: Date;
}, authored: Raw, privateKey: KeyObject) => string;
export declare const readAuthorship: (token: unknown) => AuthorshipStatement | null;
export declare const openAuthorship: (token: unknown, publicKey: string | KeyObject) => AuthorshipStatement | null;
export declare const authorshipSignature: (token: string) => string;
export type AuthorshipCheck = {
    ok: true;
    statement: AuthorshipStatement;
} | {
    ok: false;
    reason: string;
};
export interface AuthorshipAliases {
    resolve: (canonical: string) => string;
    variants: (message: Raw) => Raw[];
}
export declare function checkAuthorship(message: Raw, token: unknown, options: {
    publicKey: string | KeyObject | null | undefined;
    now?: number;
    seen?: Map<string, string>;
    aliases?: AuthorshipAliases;
}): AuthorshipCheck;
export declare const isWireMessage: (value: unknown) => value is Raw;
export declare const carriesAuthoredFields: (value: Raw) => boolean;
export declare function visitWireMessages(value: unknown, visit: (message: Raw, top: boolean) => void): void;
export declare const isHostAuthored: (message: Raw, host: string) => boolean;
export declare const isHostStatementType: (message: Raw) => boolean;
export declare function authorshipInstances(value: unknown, host: string): Set<string>;
export interface GuardOptions {
    host: string;
    keys: Map<string, string | KeyObject | null>;
    now?: number;
    seen?: Map<string, string>;
    aliases?: AuthorshipAliases;
    onRefused?: (message: Raw, reason: string) => void;
}
export declare function guardWireMessages(value: unknown, options: GuardOptions): {
    top: AuthorshipState | null;
    refused: number;
};
export declare const unverifiedAuthor: () => {
    id: string;
    username: string;
    global_name: string;
    discriminator: string;
    avatar: null;
    avatar_decoration_data: null;
    banner: null;
    public_flags: number;
    bot: boolean;
    system: boolean;
};
export declare function applyAuthorshipPlaceholders<T>(value: T): T;
export {};
//# sourceMappingURL=Authorship.d.ts.map