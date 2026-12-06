"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_BULK_SUBSCRIPTIONS = void 0;
exports.onGuildSubscriptionsBulk = onGuildSubscriptionsBulk;
const LazyRequest_1 = require("./LazyRequest");
const schemas_1 = require("@spacebar/schemas");
const instanceOf_1 = require("./instanceOf");
exports.MAX_BULK_SUBSCRIPTIONS = 100;
async function onGuildSubscriptionsBulk(payload) {
    const startTime = Date.now();
    instanceOf_1.check.call(this, schemas_1.GuildSubscriptionsBulkSchema, payload.d);
    const body = payload.d;
    for (const guildId of Object.keys(body.subscriptions).slice(0, exports.MAX_BULK_SUBSCRIPTIONS)) {
        await LazyRequest_1.onLazyRequest.call(this, {
            ...payload,
            d: {
                guild_id: guildId,
                ...body.subscriptions[guildId],
            },
        });
    }
    console.log(`[Gateway/${this.user_id}] GuildSubscriptionsBulk processed ${Object.keys(body.subscriptions).length} subscriptions for user ${this.user_id} in ${Date.now() - startTime}ms`);
}
//# sourceMappingURL=GuildSubscriptionsBulk.js.map