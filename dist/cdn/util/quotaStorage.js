"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotaStorageCoordinator = void 0;
const HTTPError_1 = require("lambert-server/HTTPError");
class QuotaStorageCoordinator {
    ledger;
    adapter;
    constructor(ledger, adapter) {
        this.ledger = ledger;
        this.adapter = adapter;
    }
    async write(request, data) {
        await this.perform(request, () => this.adapter.write(request, data));
    }
    async clone(request, source) {
        await this.perform(request, () => this.adapter.clone(request, source));
    }
    async perform(request, write) {
        const reservation = await this.ledger.reserve(request);
        if (!reservation.created) {
            if (reservation.operation.state === "complete")
                return;
            throw new HTTPError_1.HTTPError("Storage operation requires recovery", 409);
        }
        try {
            const result = await write();
            if (result.generation !== request.id)
                throw new HTTPError_1.HTTPError("Storage generation mismatch", 503);
            await this.ledger.finalize(request.namespace, request.id, result.bytes);
        }
        catch (error) {
            if (await this.adapter.unchanged(request).catch(() => false))
                await this.ledger.cancelUnchanged(request.namespace, request.id);
            throw error;
        }
    }
    async delete(namespace, path, generation) {
        await this.ledger.deleteConfirmed(namespace, path, generation, () => this.adapter.remove(path, generation));
    }
}
exports.QuotaStorageCoordinator = QuotaStorageCoordinator;
//# sourceMappingURL=quotaStorage.js.map