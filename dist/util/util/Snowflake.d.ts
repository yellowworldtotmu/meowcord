/**
 * A container for useful snowflake-related methods.
 */
export declare class Snowflake {
    static readonly EPOCH = 1420070400000;
    static INCREMENT: bigint;
    static processId: bigint;
    static workerId: bigint;
    constructor();
    /**
     * A Twitter-like snowflake, except the epoch is 2015-01-01T00:00:00.000Z
     * ```
     * If we have a snowflake '266241948824764416' we can represent it as binary:
     *
     * 64                                          22     17     12          0
     *  000000111011000111100001101001000101000000  00001  00000  000000000000
     *       number of ms since Discord epoch       worker  pid    increment
     * ```
     * @typedef {string} Snowflake
     */
    /**
     * Transforms a snowflake from a decimal string to a bit string.
     * @param  {Snowflake} num Snowflake to be transformed
     * @returns {string}
     * @private
     */
    private static idToBinary;
    static lastTime: number;
    static generateWorkerProcess(): bigint;
    static generate(): string;
    static FEDERATED_WORKER: bigint;
    static FEDERATED_INCREMENT: bigint;
    static generateAt(timestamp: number): string;
    static timestampOf(snowflake: string): number;
    /**
     * A deconstructed snowflake.
     * @typedef {Object} DeconstructedSnowflake
     * @property {number} timestamp Timestamp the snowflake was created
     * @property {Date} date Date the snowflake was created
     * @property {number} workerID Worker ID in the snowflake
     * @property {number} processID Process ID in the snowflake
     * @property {number} increment Increment in the snowflake
     * @property {string} binary Binary representation of the snowflake
     */
    /**
     * Deconstructs a Discord snowflake.
     * @param {Snowflake} snowflake Snowflake to deconstruct
     * @returns {DeconstructedSnowflake} Deconstructed snowflake
     */
    static deconstruct(snowflake: string): {
        timestamp: number;
        workerID: number;
        processID: number;
        increment: number;
        binary: string;
    };
}
//# sourceMappingURL=Snowflake.d.ts.map