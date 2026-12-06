"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventWork = void 0;
const node_async_hooks_1 = require("node:async_hooks");
const ProcessLifecycle_1 = require("../ProcessLifecycle");
class EventWork {
    static context = new node_async_hooks_1.AsyncLocalStorage();
    static scopes = new Set();
    static registered = false;
    static draining = false;
    pending = new Set();
    closed = false;
    run(callback) {
        if ((this.closed || EventWork.draining || ProcessLifecycle_1.ProcessLifecycle.state === "draining" || ProcessLifecycle_1.ProcessLifecycle.state === "stopped") && !EventWork.context.getStore()?.active)
            return;
        if (!EventWork.registered) {
            EventWork.registered = true;
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("draining", () => EventWork.drain());
        }
        const context = { active: true };
        try {
            const result = EventWork.context.run(context, callback);
            if (!result || typeof result.then !== "function") {
                context.active = false;
                return;
            }
            EventWork.scopes.add(this);
            const work = Promise.resolve(result)
                .then(() => { }, () => console.error("[Event] Async callback failed"))
                .finally(() => {
                context.active = false;
                this.pending.delete(work);
                if (!this.pending.size)
                    EventWork.scopes.delete(this);
            });
            this.pending.add(work);
        }
        catch {
            context.active = false;
            console.error("[Event] Callback failed");
        }
    }
    async close() {
        this.closed = true;
        await this.wait();
    }
    async wait() {
        while (this.pending.size)
            await Promise.all(this.pending);
    }
    static async drain() {
        this.draining = true;
        while (this.scopes.size)
            await Promise.all(Array.from(this.scopes, (scope) => scope.wait()));
    }
}
exports.EventWork = EventWork;
//# sourceMappingURL=EventWork.js.map