"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storageOwnership = void 0;
// Copyright Spacebar & contributors 2026 (AGPLv3)
const node_async_hooks_1 = require("node:async_hooks");
exports.storageOwnership = new node_async_hooks_1.AsyncLocalStorage();
//# sourceMappingURL=storageOwnership.js.map