type BackgroundTracker = (work: Promise<unknown>) => void;
export declare function useBackgroundTracker(next: BackgroundTracker): void;
export declare function trackBackground<T>(work: Promise<T>): Promise<T>;
export {};
//# sourceMappingURL=BackgroundWork.d.ts.map