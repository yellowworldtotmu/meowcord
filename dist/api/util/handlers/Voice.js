"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVoiceRegions = getVoiceRegions;
const util_1 = require("@spacebar/util");
const ipAddress_1 = require("../utility/ipAddress");
async function getVoiceRegions(ipAddress, vip) {
    const regions = util_1.Config.get().regions;
    const availableRegions = regions.available.filter((ar) => (vip ? true : !ar.vip));
    let optimalId = regions.default;
    if (!regions.useDefaultAsOptimal) {
        const clientIpAnalysis = await util_1.IpDataClient.getIpInfo(ipAddress);
        let min = Number.POSITIVE_INFINITY;
        for (const ar of availableRegions) {
            //TODO the endpoint location should be saved in the database if not already present to prevent IPAnalysis call
            const dist = (0, ipAddress_1.distanceBetweenLocations)(clientIpAnalysis, ar.location || (await util_1.IpDataClient.getIpInfo(ar.endpoint)));
            if (dist < min) {
                min = dist;
                optimalId = ar.id;
            }
        }
    }
    return availableRegions.map((ar) => ({
        id: ar.id,
        name: ar.name,
        custom: ar.custom,
        deprecated: ar.deprecated,
        optimal: ar.id === optimalId,
    }));
}
//# sourceMappingURL=Voice.js.map