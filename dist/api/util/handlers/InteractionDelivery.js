"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTERACTION_RESPONSE_WINDOW_MS = void 0;
exports.deliverOverHttp = deliverOverHttp;
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const Application_1 = require("./Application");
const Interaction_1 = require("./Interaction");
exports.INTERACTION_RESPONSE_WINDOW_MS = 3000;
async function deliverOverHttp(applicationId, url, interaction, payload, deadline) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error("Interaction response window closed")), Math.max(0, deadline - Date.now()));
    const expired = new Promise((_, reject) => controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true }));
    expired.catch(() => { });
    const within = (work) => Promise.race([work, expired]);
    try {
        const key = await within((0, Application_1.ensureInteractionKeys)(applicationId));
        const res = await within((0, Application_1.postSignedInteraction)(url, key, payload, undefined, applicationId, {
            signal: controller.signal,
            timeoutMs: Math.min(exports.INTERACTION_RESPONSE_WINDOW_MS, Math.max(1, Math.ceil(deadline - Date.now()))),
        }));
        if (!res.ok)
            throw new Error(`endpoint returned ${res.status}`);
        const callback = (await within(res.json()));
        const validate = (0, schemas_1.getAjv)().getSchema("InteractionCallbacksSchema");
        if (validate && !validate(callback))
            throw new Error("endpoint returned an invalid interaction response");
        if (interaction.acknowledged)
            return;
        controller.signal.throwIfAborted();
        await (0, Interaction_1.processInteractionCallback)(interaction, callback);
    }
    catch (error) {
        const late = controller.signal.aborted;
        console.error(`[Interactions] HTTP delivery for application ${applicationId} failed:`, late ? "deadline" : (error?.code ?? "transport failure"));
        if (interaction.acknowledged || late)
            return;
        interaction.failureSent = true;
        await (0, util_1.saveInteraction)(interaction).catch(() => { });
        await (0, Interaction_1.emitInteractionFailure)(interaction).catch(() => { });
    }
    finally {
        clearTimeout(timer);
    }
}
//# sourceMappingURL=InteractionDelivery.js.map