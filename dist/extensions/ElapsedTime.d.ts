export declare class ElapsedTime {
    private readonly timeNanos;
    constructor(timeNanos: bigint);
    get totalNanoseconds(): bigint;
    get totalMicroseconds(): number;
    get totalMilliseconds(): number;
    get totalSeconds(): number;
    get totalMinutes(): number;
    get totalHours(): number;
    get totalDays(): number;
    get nanoseconds(): number;
    get microseconds(): number;
    get milliseconds(): number;
    get seconds(): number;
    get minutes(): number;
    get hours(): number;
    get days(): number;
    toString(): string;
}
//# sourceMappingURL=ElapsedTime.d.ts.map