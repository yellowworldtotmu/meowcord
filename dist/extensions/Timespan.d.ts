/**
 * Represents a timespan with a start and end time.
 */
export declare class TimeSpan {
    readonly start: number;
    readonly end: number;
    constructor(start?: number, end?: number);
    static fromDates(startDate: number, endDate: number): TimeSpan;
    static fromMillis(millis: number): TimeSpan;
    static fromSeconds(seconds: number): TimeSpan;
    get totalMillis(): number;
    get millis(): number;
    get totalSeconds(): number;
    get seconds(): number;
    get totalMinutes(): number;
    get minutes(): number;
    get totalHours(): number;
    get hours(): number;
    get totalDays(): number;
    get days(): number;
    get weekDays(): number;
    get totalWeeks(): number;
    get weeks(): number;
    get totalMonths(): number;
    get months(): number;
    get totalYears(): number;
    get years(): number;
    toString(includeWeeks?: boolean, includeMillis?: boolean): string;
    toShortString(includeWeeks?: boolean, includeMillis?: boolean, withSpaces?: boolean): string;
    get startDate(): Date;
    get endDate(): Date;
}
//# sourceMappingURL=Timespan.d.ts.map