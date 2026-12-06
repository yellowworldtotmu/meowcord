"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ruleSwitchOn = exports.isDryRun = exports.rulePolicy = void 0;
exports.createdAtOf = createdAtOf;
exports.exemptionFrom = exemptionFrom;
const util_1 = require("@spacebar/util");
const AutomodPolicy_1 = require("@spacebar/util/util/AutomodPolicy");
const rulePolicy = (key) => (0, AutomodPolicy_1.policyFor)(util_1.Config.get().automod.policies, key);
exports.rulePolicy = rulePolicy;
const isDryRun = (key) => (0, exports.rulePolicy)(key).dryRun;
exports.isDryRun = isDryRun;
const ruleSwitchOn = (key) => (0, exports.rulePolicy)(key).enabled;
exports.ruleSwitchOn = ruleSwitchOn;
function createdAtOf(account) {
    const created = account.federated_instance && account.created_at ? new Date(account.created_at).getTime() : Number.NaN;
    return Number.isNaN(created) ? util_1.Snowflake.deconstruct(account.id).timestamp : created;
}
async function exemptionFrom(key, account, guild_id) {
    const policy = (0, exports.rulePolicy)(key);
    const staff = !!account && policy.exemptStaff && (account.staff ?? (account.rights !== undefined && (0, util_1.isStaffAccount)({ id: account.id, rights: account.rights }, await (0, util_1.loadStaffRoles)())));
    return (0, AutomodPolicy_1.policyExemption)(policy, account
        ? {
            user_id: account.id,
            bot: account.bot,
            verified: account.verified,
            federated: !!account.federated_instance,
            staff,
            createdAt: policy.exemptAccountAgeDays > 0 ? createdAtOf(account) : null,
        }
        : null, guild_id);
}
//# sourceMappingURL=automodPolicy.js.map