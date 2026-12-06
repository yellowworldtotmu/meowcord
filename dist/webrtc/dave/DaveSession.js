"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DaveSession = exports.DAVE_PROTOCOL_VERSION = void 0;
const Send_1 = require("../util/Send");
const Constants_1 = require("../util/Constants");
const Mls_1 = require("./Mls");
const Tls_1 = require("./Tls");
exports.DAVE_PROTOCOL_VERSION = 1;
const TRANSITION_TIMEOUT = 3000;
const externalSender = new Mls_1.ExternalSender();
const transitionListeners = [];
const sessions = new Map();
class DaveSession {
    roomId;
    groupId;
    sockets = new Map();
    keyPackages = new Map();
    leaves = [];
    epoch = 0n;
    established = false;
    proposals = [];
    transitions = new Map();
    nextTransitionId = 1;
    constructor(roomId, channelId) {
        this.roomId = roomId;
        this.groupId = Tls_1.tls.u64(BigInt(channelId));
    }
    static get(roomId, channelId) {
        let session = sessions.get(roomId);
        if (!session)
            sessions.set(roomId, (session = new DaveSession(roomId, channelId)));
        return session;
    }
    static onTransitionExecuted(listener) {
        transitionListeners.push(listener);
    }
    static find(roomId) {
        return roomId ? sessions.get(roomId) : undefined;
    }
    static count() {
        return sessions.size;
    }
    log(message) {
        console.log(`[DAVE/${this.roomId}] ${message}`);
    }
    members() {
        return this.leaves.flatMap((userId) => (userId && this.sockets.has(userId) ? [userId] : []));
    }
    send(userId, op, payload) {
        const socket = this.sockets.get(userId);
        if (socket)
            return (0, Send_1.SendBinary)(socket, op, payload);
    }
    sendJson(userId, op, d) {
        const socket = this.sockets.get(userId);
        if (socket)
            return (0, Send_1.Send)(socket, { op, d });
    }
    async join(socket) {
        this.sockets.set(socket.user_id, socket);
        await (0, Send_1.SendBinary)(socket, Constants_1.VoiceOPCodes.MLS_EXTERNAL_SENDER_PACKAGE, externalSender.package);
    }
    rebind(userId, from, to) {
        if (this.sockets.get(userId) === from)
            this.sockets.set(userId, to);
    }
    async leave(userId, socket) {
        if (socket && this.sockets.get(userId) !== socket)
            return;
        this.sockets.delete(userId);
        this.keyPackages.delete(userId);
        for (const transition of this.transitions.values())
            transition.waiting.delete(userId);
        this.flushTransitions();
        if (this.sockets.size === 0) {
            for (const transition of this.transitions.values())
                clearTimeout(transition.timer);
            sessions.delete(this.roomId);
            return;
        }
        const revoked = this.proposals.filter((p) => p.kind === "add" && p.userId === userId);
        this.proposals = this.proposals.filter((p) => !revoked.includes(p));
        await this.revoke(revoked);
        if (!this.established)
            return;
        if (this.members().length <= 1)
            await this.reset();
        await this.update();
    }
    async reset() {
        const [sole] = this.members();
        this.log(`resetting group${sole ? `, sole member ${sole}` : ""}`);
        this.established = false;
        this.epoch = 0n;
        this.leaves = [];
        this.proposals = [];
        if (!sole)
            return;
        this.keyPackages.delete(sole);
        await this.sendJson(sole, Constants_1.VoiceOPCodes.DAVE_PROTOCOL_PREPARE_EPOCH, {
            protocol_version: exports.DAVE_PROTOCOL_VERSION,
            epoch: 1,
        });
        await this.sendJson(sole, Constants_1.VoiceOPCodes.DAVE_PROTOCOL_PREPARE_TRANSITION, {
            protocol_version: exports.DAVE_PROTOCOL_VERSION,
            transition_id: 0,
        });
    }
    async onKeyPackage(socket, data) {
        const keyPackage = (0, Mls_1.parseKeyPackageMessage)(data);
        if (keyPackage.cipherSuite !== Mls_1.CIPHERSUITE_P256_AES128GCM_SHA256_P256)
            throw new Error(`Unexpected ciphersuite ${keyPackage.cipherSuite}`);
        if (keyPackage.identity.length !== 8 || keyPackage.identity.readBigUInt64BE(0).toString() !== (socket.daveId ?? socket.user_id))
            throw new Error("Key package identity does not match the authenticated user");
        for (const [userId, other] of this.sockets)
            if (userId !== socket.user_id && (other.daveId ?? userId) === (socket.daveId ?? socket.user_id))
                throw new Error(`DAVE identity of ${socket.user_id} is already used by ${userId} in this call`);
        this.sockets.set(socket.user_id, socket);
        this.keyPackages.set(socket.user_id, keyPackage.raw);
        const stale = this.proposals.filter((p) => p.kind === "add" && p.userId === socket.user_id);
        this.proposals = this.proposals.filter((p) => !stale.includes(p));
        await this.revoke(stale);
        await this.update();
    }
    async update() {
        if (!this.established) {
            const proposed = new Set(this.proposals.map((p) => p.userId));
            for (const [userId, keyPackage] of this.keyPackages)
                if (!proposed.has(userId))
                    this.proposals.push({
                        ...externalSender.add(this.groupId, this.epoch, keyPackage),
                        userId,
                        kind: "add",
                        sentTo: new Set(),
                    });
            const deliveries = [...this.keyPackages.keys()].flatMap((recipient) => {
                const unsent = this.proposals.filter((p) => p.userId !== recipient && !p.sentTo.has(recipient));
                if (!unsent.length)
                    return [];
                for (const proposal of unsent)
                    proposal.sentTo.add(recipient);
                return [this.send(recipient, Constants_1.VoiceOPCodes.MLS_PROPOSALS, this.encodeAppend(unsent))];
            });
            await Promise.all(deliveries);
            return;
        }
        const fresh = [];
        const proposedRemovals = new Set(this.proposals.filter((p) => p.kind === "remove").map((p) => p.leaf));
        const proposedAdds = new Set(this.proposals.filter((p) => p.kind === "add").map((p) => p.userId));
        this.leaves.forEach((userId, leaf) => {
            if (userId === null || proposedRemovals.has(leaf))
                return;
            if (this.sockets.has(userId) && !this.keyPackages.has(userId))
                return;
            fresh.push({
                ...externalSender.remove(this.groupId, this.epoch, leaf),
                userId,
                kind: "remove",
                leaf,
                sentTo: new Set(),
            });
        });
        for (const [userId, keyPackage] of this.keyPackages) {
            if (proposedAdds.has(userId))
                continue;
            fresh.push({
                ...externalSender.add(this.groupId, this.epoch, keyPackage),
                userId,
                kind: "add",
                sentTo: new Set(),
            });
        }
        if (!fresh.length)
            return;
        this.proposals.push(...fresh);
        this.log(`proposing ${fresh.map((p) => `${p.kind} ${p.userId}`).join(", ")} at epoch ${this.epoch}`);
        const recipients = this.members();
        for (const proposal of fresh)
            for (const recipient of recipients)
                proposal.sentTo.add(recipient);
        await this.broadcast(recipients, this.encodeAppend(fresh));
    }
    async onCommitWelcome(socket, data) {
        const reader = new Tls_1.TlsReader(data);
        const commit = (0, Mls_1.readCommitMessage)(reader);
        const welcome = Buffer.from(reader.buffer.subarray(reader.offset));
        if (!commit.groupId.equals(this.groupId))
            throw new Error("Commit is for another group");
        if (commit.epoch !== this.epoch)
            return this.log(`ignoring commit from ${socket.user_id} for epoch ${commit.epoch}, current epoch is ${this.epoch}`);
        if (commit.senderType !== Mls_1.SenderType.Member)
            throw new Error("Commit sender must be a member");
        if (this.established ? this.leaves[commit.senderIndex] !== socket.user_id : commit.senderIndex !== 0)
            throw new Error("Commit sender does not match the authenticated user");
        if (commit.inlineProposals > 0)
            throw new Error("Commit contains inline proposals");
        if (!this.established && this.leaves.length === 0 && this.keyPackages.has(socket.user_id) === false)
            throw new Error("Committer has no pending group");
        const referenced = commit.proposalRefs.map((ref) => this.proposals.find((p) => p.ref.equals(ref)));
        if (!referenced.length || referenced.some((p) => !p))
            return this.log(`ignoring commit from ${socket.user_id} with unknown proposals`);
        const applied = referenced;
        const previousMembers = this.established ? this.members() : [socket.user_id];
        const leaves = this.established ? [...this.leaves] : [socket.user_id];
        for (const proposal of applied)
            if (proposal.kind === "remove")
                leaves[proposal.leaf] = null;
        const added = [];
        for (const proposal of applied) {
            if (proposal.kind !== "add")
                continue;
            const blank = leaves.indexOf(null);
            if (blank === -1)
                leaves.push(proposal.userId);
            else
                leaves[blank] = proposal.userId;
            added.push(proposal.userId);
            this.keyPackages.delete(proposal.userId);
        }
        while (leaves.length && leaves[leaves.length - 1] === null)
            leaves.pop();
        if (!this.established)
            this.keyPackages.delete(socket.user_id);
        this.leaves = leaves;
        this.epoch += 1n;
        this.established = true;
        this.proposals = [];
        const transitionId = this.nextTransitionId;
        this.nextTransitionId = (this.nextTransitionId % 0xffff) + 1;
        this.log(`commit from ${socket.user_id} accepted, epoch ${this.epoch}, transition ${transitionId}, leaves [${leaves.join(", ")}]`);
        const waiting = new Set(this.members());
        this.transitions.set(transitionId, {
            waiting,
            timer: setTimeout(() => this.execute(transitionId), TRANSITION_TIMEOUT),
        });
        const announce = Buffer.concat([Tls_1.tls.u16(transitionId), commit.raw]);
        await this.broadcast(previousMembers.filter((userId) => this.sockets.has(userId) && !added.includes(userId)), announce, Constants_1.VoiceOPCodes.MLS_ANNOUNCE_COMMIT_TRANSITION);
        if (welcome.length)
            await this.broadcast(added, Buffer.concat([Tls_1.tls.u16(transitionId), welcome]), Constants_1.VoiceOPCodes.MLS_WELCOME);
        await this.update();
    }
    async onReadyForTransition(userId, transitionId) {
        const transition = this.transitions.get(transitionId);
        if (!transition)
            return;
        transition.waiting.delete(userId);
        this.flushTransitions();
    }
    async onInvalidCommitWelcome(userId, transitionId) {
        this.log(`${userId} flagged transition ${transitionId} as invalid`);
        this.keyPackages.delete(userId);
        if (!this.established)
            return;
        if (this.leaves.includes(userId)) {
            const leaf = this.leaves.indexOf(userId);
            if (!this.proposals.some((p) => p.kind === "remove" && p.leaf === leaf)) {
                const proposal = {
                    ...externalSender.remove(this.groupId, this.epoch, leaf),
                    userId,
                    kind: "remove",
                    leaf,
                    sentTo: new Set(),
                };
                this.proposals.push(proposal);
                await this.broadcast(this.members().filter((id) => id !== userId), this.encodeAppend([proposal]));
            }
        }
    }
    flushTransitions() {
        for (const [id, transition] of this.transitions)
            if (transition.waiting.size === 0)
                this.execute(id);
    }
    execute(transitionId) {
        const transition = this.transitions.get(transitionId);
        if (!transition)
            return;
        clearTimeout(transition.timer);
        this.transitions.delete(transitionId);
        for (const userId of this.members())
            this.sendJson(userId, Constants_1.VoiceOPCodes.DAVE_PROTOCOL_EXECUTE_TRANSITION, {
                transition_id: transitionId,
            });
        for (const listener of transitionListeners)
            listener(this.roomId);
    }
    encodeAppend(proposals) {
        return Buffer.concat([Tls_1.tls.u8(0), Tls_1.tls.vector(proposals.map((p) => p.message))]);
    }
    encodeRevoke(refs) {
        return Buffer.concat([Tls_1.tls.u8(1), Tls_1.tls.vector(refs.map((ref) => Tls_1.tls.opaque(ref)))]);
    }
    async revoke(proposals) {
        await Promise.all(proposals.flatMap((proposal) => [...proposal.sentTo].map((recipient) => this.send(recipient, Constants_1.VoiceOPCodes.MLS_PROPOSALS, this.encodeRevoke([proposal.ref])))));
    }
    async broadcast(userIds, payload, op = Constants_1.VoiceOPCodes.MLS_PROPOSALS) {
        await Promise.all(userIds.map((userId) => this.send(userId, op, payload)));
    }
}
exports.DaveSession = DaveSession;
//# sourceMappingURL=DaveSession.js.map