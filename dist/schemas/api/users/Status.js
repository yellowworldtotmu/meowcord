"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InternalStatusOrder = exports.PublicStatusOrder = void 0;
var PublicStatusOrder;
(function (PublicStatusOrder) {
    PublicStatusOrder[PublicStatusOrder["online"] = 0] = "online";
    PublicStatusOrder[PublicStatusOrder["idle"] = 1] = "idle";
    PublicStatusOrder[PublicStatusOrder["dnd"] = 2] = "dnd";
    PublicStatusOrder[PublicStatusOrder["offline"] = 3] = "offline";
})(PublicStatusOrder || (exports.PublicStatusOrder = PublicStatusOrder = {}));
var InternalStatusOrder;
(function (InternalStatusOrder) {
    InternalStatusOrder[InternalStatusOrder["online"] = 0] = "online";
    InternalStatusOrder[InternalStatusOrder["idle"] = 1] = "idle";
    InternalStatusOrder[InternalStatusOrder["dnd"] = 2] = "dnd";
    InternalStatusOrder[InternalStatusOrder["invisible"] = 3] = "invisible";
    InternalStatusOrder[InternalStatusOrder["offline"] = 4] = "offline";
    InternalStatusOrder[InternalStatusOrder["unknown"] = 5] = "unknown";
})(InternalStatusOrder || (exports.InternalStatusOrder = InternalStatusOrder = {}));
//# sourceMappingURL=Status.js.map