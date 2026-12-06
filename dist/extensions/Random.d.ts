export declare class Random {
    static nextInt(min?: number, max?: number): number;
    static nextDouble(min?: number, max?: number): number;
    static nextBytes(count: number): Uint8Array;
    static nextBytesArray(count: number): number[];
    static getItems<T>(items: T[], count: number): T[];
    static shuffle<T>(items: T[]): T[];
    static getString(choices: string, length: number): string;
    static getHexString(length: number): string;
}
//# sourceMappingURL=Random.d.ts.map