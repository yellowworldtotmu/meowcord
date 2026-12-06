export declare function arrayPartition<T>(array: T[], filter: (elem: T) => boolean): [T[], T[]];
export declare function arrayRemove<T>(array: T[], item: T): void;
export declare function arrayDistinctBy<T, M>(array: T[], selector: (elem: T) => M): T[];
export declare function arrayGroupBy<T, M>(array: T[], selector: (elem: T) => M): Map<M, T[]>;
export declare function arrayDistributeSequentially<T>(array: T[], count: number): T[][];
export declare function arraySum(array: number[]): number;
//# sourceMappingURL=Array.d.ts.map