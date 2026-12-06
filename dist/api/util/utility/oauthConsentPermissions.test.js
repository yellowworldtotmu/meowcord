"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const authorize_1 = tslib_1.__importDefault(require("../../routes/oauth2/authorize"));
const userId = "100000000000000001";
const applicationId = "100000000000000002";
const getConsent = authorize_1.default.stack.find((layer) => layer.route?.stack.some((handler) => handler.method === "get")).route.stack.at(-1).handle;
(0, node_test_1.afterEach)(() => node_test_1.mock.restoreAll());
async function consent(members, defaultRoles) {
    node_test_1.mock.method(database_1.Application, "findOne", async () => Object.assign(new database_1.Application(), { id: applicationId, redirect_uris: [] }));
    node_test_1.mock.method(database_1.ApplicationAuthorization, "findOne", async () => null);
    node_test_1.mock.method(database_1.User, "findOneOrFail", async () => Object.assign(new database_1.User(), { id: userId, username: "Member" }));
    const memberQuery = node_test_1.mock.method(database_1.Member, "find", async (options) => {
        strict_1.default.equal(options.select.roles.permissions, true, "permission bits must survive the role projection");
        return members;
    });
    const roleQuery = node_test_1.mock.method(database_1.Role, "find", async (options) => {
        const ids = options.where.id.value;
        strict_1.default.deepEqual(ids, [...new Set(members.map((member) => member.guild.id))]);
        strict_1.default.deepEqual(options.select, { id: true, permissions: true });
        return defaultRoles;
    });
    let response;
    await getConsent({
        query: { client_id: applicationId, scope: "identify" },
        user_id: userId,
    }, { json: (value) => (response = value) }, () => strict_1.default.fail("unexpected next()"));
    strict_1.default.equal(memberQuery.mock.callCount(), 1);
    strict_1.default.equal(roleQuery.mock.callCount(), members.length ? 1 : 0, "default roles must be fetched in one batch");
    return response.guilds;
}
function member(guildId, roles = [], ownerId = "other") {
    return Object.assign(new database_1.Member(), {
        id: userId,
        guild: { id: guildId, owner_id: ownerId, name: guildId },
        roles,
        user: { flags: 0 },
        communication_disabled_until: null,
    });
}
function role(id, permissions) {
    return Object.assign(new database_1.Role(), { id, permissions: permissions.toString() });
}
(0, node_test_1.test)("OAuth consent includes default and assigned permissions for ordinary members in a single batch", async () => {
    const view = util_1.Permissions.FLAGS.VIEW_CHANNEL;
    const manage = util_1.Permissions.FLAGS.MANAGE_GUILD;
    const guilds = await consent([member("200000000000000001"), member("200000000000000002", [role("300000000000000001", manage)])], [role("200000000000000001", view), role("200000000000000002", view)]);
    strict_1.default.equal(guilds[0].permissions, view.toString());
    strict_1.default.equal(guilds[1].permissions, (view | manage).toString());
});
(0, node_test_1.test)("OAuth consent preserves administrator and owner access", async () => {
    const guilds = await consent([member("200000000000000001", [role("300000000000000001", util_1.Permissions.FLAGS.ADMINISTRATOR)]), member("200000000000000002", [], userId)], [role("200000000000000001", util_1.Permissions.FLAGS.VIEW_CHANNEL), role("200000000000000002", util_1.Permissions.FLAGS.VIEW_CHANNEL)]);
    strict_1.default.equal(new util_1.Permissions(guilds[0].permissions).has("MANAGE_GUILD"), true);
    strict_1.default.equal(guilds[1].permissions, new util_1.Permissions(util_1.Permissions.ALL).bitfield.toString());
});
(0, node_test_1.test)("OAuth consent tolerates an absent default role and skips role lookup when there are no memberships", async () => {
    strict_1.default.deepEqual(await consent([], []), []);
    node_test_1.mock.restoreAll();
    const guilds = await consent([member("200000000000000001", [role("300000000000000001", util_1.Permissions.FLAGS.MANAGE_GUILD)])], []);
    strict_1.default.equal(guilds[0].permissions, util_1.Permissions.FLAGS.MANAGE_GUILD.toString());
});
//# sourceMappingURL=oauthConsentPermissions.test.js.map