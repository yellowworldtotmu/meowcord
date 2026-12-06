"use strict";
// TODO: Need a way to allow camalCase and pascal_case without just duplicating the schema
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentifySchema = void 0;
const schemas_1 = require("@spacebar/schemas");
// TODO: can we get rid of this somehow?
exports.IdentifySchema = {
    token: String,
    $intents: BigInt, // discord uses a Integer for bitfields we use bigints tho. | instanceOf will automatically convert the Number to a BigInt
    $properties: Object,
    // {
    // 	// discord uses $ in the property key for bots, so we need to double prefix it, because instanceOf treats $ (prefix) as a optional key
    // 	$os: String,
    // 	$os_arch: String,
    // 	$browser: String,
    // 	$device: String,
    // 	$$os: String,
    // 	$$browser: String,
    // 	$$device: String,
    // 	$browser_user_agent: String,
    // 	$browser_version: String,
    // 	$os_version: String,
    // 	$referrer: String,
    // 	$$referrer: String,
    // 	$referring_domain: String,
    // 	$$referring_domain: String,
    // 	$referrer_current: String,
    // 	$referring_domain_current: String,
    // 	$release_channel: String,
    // 	$client_build_number: Number,
    // 	$client_event_source: String,
    // 	$client_version: String,
    // 	$system_locale: String,
    // 	$window_manager: String,
    // 	$distro: String,
    // },
    $presence: schemas_1.ActivitySchema,
    $compress: Boolean,
    $large_threshold: Number,
    $shard: [BigInt, BigInt],
    $guild_subscriptions: Boolean,
    $capabilities: Number,
    $client_state: Object,
    $clientState: Object,
    $v: Number,
    $version: Number,
    $qos_token: String,
};
//# sourceMappingURL=IdentifySchema.js.map