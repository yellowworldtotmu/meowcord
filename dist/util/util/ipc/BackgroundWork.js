"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useBackgroundTracker = useBackgroundTracker;
exports.trackBackground = trackBackground;
let tracker;
function useBackgroundTracker(next) {
    tracker = next;
}
function trackBackground(work) {
    tracker?.(work);
    return work;
}
//# sourceMappingURL=BackgroundWork.js.map