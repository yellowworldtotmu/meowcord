export declare class DateBuilder {
    private date;
    constructor(date?: Date);
    addYears(years: number): this;
    addMonths(months: number): this;
    addDays(days: number): this;
    addHours(hours: number): this;
    addMinutes(minutes: number): this;
    addSeconds(seconds: number): this;
    addMillis(millis: number): this;
    withDate(year: number, month: number, day: number | undefined): this;
    withTime(hour: number, minute?: number, second?: number, millisecond?: number): this;
    atStartOfDay(): this;
    atEndOfDay(): this;
    build(): Date;
    buildTimestamp(): number;
}
//# sourceMappingURL=DateBuilder.d.ts.map