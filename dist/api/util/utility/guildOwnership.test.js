"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const rights = tslib_1.__importStar(require("@spacebar/util/util/Rights"));
const permissions = tslib_1.__importStar(require("@spacebar/util/util/Permissions"));
const events = tslib_1.__importStar(require("@spacebar/util/util/ipc/Event"));
const _guild_id_1 = tslib_1.__importDefault(require("../../routes/guilds/#guild_id"));
const guildId = "100000000000000001";
const ownerId = "100000000000000002";
const recipientId = "100000000000000003";
const otherId = "100000000000000004";
const patch = _guild_id_1.default.stack.find((layer) => layer.route?.stack.some((handler) => handler.method === "patch")).route.stack.at(-1).handle;
const validate = (0, schemas_1.getAjv)().getSchema("GuildUpdateSchema");
let guild;
let currentOwner;
let memberExists;
let memberIsBot;
let memberStillExists;
let saved;
let response;
let auditEntries;
let emitted;
(0, node_test_1.beforeEach)(() => {
    currentOwner = ownerId;
    memberExists = memberStillExists = true;
    memberIsBot = saved = false;
    response = {};
    auditEntries = [];
    emitted = [];
    guild = Object.assign(new database_1.Guild(), {
        id: guildId,
        owner_id: ownerId,
        name: "Original",
        features: [],
        channel_ordering: [],
    });
    node_test_1.mock.method(guild, "toJSON", () => ({
        id: guild.id,
        owner_id: guild.owner_id,
        name: guild.name,
    }));
    node_test_1.mock.method(database_1.Guild, "findOneOrFail", async () => guild);
    node_test_1.mock.method(database_1.Member, "findOne", async (options) => {
        strict_1.default.deepEqual(options.where, { guild_id: guildId, id: recipientId });
        return memberExists ? { id: recipientId, user: { bot: memberIsBot } } : null;
    });
    const manager = {
        findOneOrFail: async () => ({ id: guildId, owner_id: currentOwner }),
        findOne: async () => (memberStillExists ? { id: recipientId } : null),
        save: async () => {
            saved = true;
        },
    };
    node_test_1.mock.method(database_1.Guild, "getRepository", () => ({
        manager: {
            transaction: async (callback) => callback(manager),
        },
    }));
    node_test_1.mock.method(rights, "getRights", async () => new util_1.Rights("MANAGE_GUILDS"));
    node_test_1.mock.method(permissions, "getPermission", async () => new util_1.Permissions("MANAGE_GUILD"));
    node_test_1.mock.method(database_1.AuditLog, "log", async (entry) => {
        strict_1.default.equal(saved, true, "audit entry must follow successful persistence");
        auditEntries.push(entry);
    });
    node_test_1.mock.method(events, "emitEvent", async (event) => {
        strict_1.default.equal(saved, true, "gateway update must follow successful persistence");
        emitted.push(event);
    });
});
(0, node_test_1.afterEach)(() => node_test_1.mock.restoreAll());
async function update(body, userId = ownerId) {
    strict_1.default.equal(validate(body), true, JSON.stringify(validate.errors));
    await patch({ body, user_id: userId, params: { guild_id: guildId }, headers: {} }, { json: (data) => (response = data) }, () => strict_1.default.fail("unexpected next()"));
}
(0, node_test_1.test)("accepts the client's ownership-only payload and reports the new owner", async () => {
    await update({ owner_id: recipientId });
    strict_1.default.equal(saved, true);
    strict_1.default.equal(guild.owner_id, recipientId);
    strict_1.default.equal(response.owner_id, recipientId);
    const audit = auditEntries[0];
    strict_1.default.deepEqual(audit.changes, [{ key: "owner_id", old_value: ownerId, new_value: recipientId }]);
    const event = emitted[0];
    strict_1.default.equal(event.event, "GUILD_UPDATE");
    strict_1.default.equal(event.data.owner_id, recipientId);
});
(0, node_test_1.test)("rejects ownership changes by managers, even with instance management rights", async () => {
    await strict_1.default.rejects(update({ owner_id: recipientId }, otherId), (error) => error.code === 50013);
    strict_1.default.equal(saved, false);
});
(0, node_test_1.test)("rejects a recipient who is not a member of this guild", async () => {
    memberExists = false;
    await strict_1.default.rejects(update({ owner_id: recipientId }), (error) => error.code === 10007);
    strict_1.default.equal(saved, false);
});
(0, node_test_1.test)("rejects bot recipients", async () => {
    memberIsBot = true;
    await strict_1.default.rejects(update({ owner_id: recipientId }));
    strict_1.default.equal(saved, false);
});
(0, node_test_1.test)("rejects a competing transfer once the actor is no longer the owner", async () => {
    currentOwner = otherId;
    await strict_1.default.rejects(update({ owner_id: recipientId }), (error) => error.code === 50013);
    strict_1.default.equal(saved, false);
    strict_1.default.equal(emitted.length, 0);
    strict_1.default.equal(auditEntries.length, 0);
});
(0, node_test_1.test)("rejects a recipient who left before the transfer was saved", async () => {
    memberStillExists = false;
    await strict_1.default.rejects(update({ owner_id: recipientId }), (error) => error.code === 10007);
    strict_1.default.equal(saved, false);
});
(0, node_test_1.test)("ordinary settings edits preserve a concurrently transferred owner", async () => {
    currentOwner = otherId;
    await update({ name: "Renamed" });
    strict_1.default.equal(response.name, "Renamed");
    strict_1.default.equal(response.owner_id, otherId);
    const audit = auditEntries[0];
    strict_1.default.deepEqual(audit.changes, [{ key: "name", old_value: "Original", new_value: "Renamed" }]);
});
(0, node_test_1.test)("rejects malformed owner IDs at schema validation", () => {
    for (const owner_id of [null, "", "abc", "-1", "1.5", "123456789012345678901", {}, []]) {
        strict_1.default.equal(validate({ owner_id }), false, `accepted ${JSON.stringify(owner_id)}`);
    }
    strict_1.default.equal(validate({ name: "Ordinary edit" }), true);
});
//# sourceMappingURL=guildOwnership.test.js.map