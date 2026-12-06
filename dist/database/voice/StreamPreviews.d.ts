import { Stream } from "../entities/Stream";
export declare const StreamPreviews: Map<string, string>;
export declare class GoLiveStreams {
    static key(stream: Stream): string;
    static region(stream: Stream): string;
    static viewers(stream: Stream): Promise<string[]>;
    static publishUpdate(streamId: string, pausedState?: boolean): Promise<void>;
    static end(ownerId: string, reason?: string): Promise<void>;
}
//# sourceMappingURL=StreamPreviews.d.ts.map