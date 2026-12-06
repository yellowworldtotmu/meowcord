import { CustomGame } from "@spacebar/database";
export interface DetectableGame {
    id: string;
    name: string;
    aliases?: string[];
    executables?: unknown[];
    icon_hash?: string | null;
    cover_image_hash?: string | null;
    themes?: string[];
    third_party_skus?: unknown[];
    overlay?: boolean;
    overlay_warn?: boolean;
    overlay_compatibility_hook?: boolean;
    overlay_methods?: number;
    hook?: boolean;
    content_classification?: unknown;
    [key: string]: unknown;
}
type GameIndex = {
    games: DetectableGame[];
    byId: Map<string, DetectableGame>;
    expires: number;
};
export declare const cleanGameAliases: (aliases: string[] | undefined) => string[];
export declare const serializeCustomGame: (game: CustomGame) => {
    id: string;
    name: string;
    aliases: string[];
    icon_hash: string | null;
    cover_image_hash: string | null;
    created_at: Date;
};
export declare const customGameToDetectable: (game: CustomGame) => DetectableGame;
export declare const DetectableGames: {
    load(): Promise<GameIndex>;
    /** Call after adding, changing or removing a custom game. */
    invalidateCustom(): void;
    loadRemote(): Promise<GameIndex>;
    search(query: string, limit?: number): Promise<DetectableGame[]>;
    suggested(): Promise<string[]>;
    toGame(game: DetectableGame): {
        id: string;
        name: string;
        description: string;
        aliases: string[];
        executables: unknown[];
        overlay: boolean;
        overlay_warn: boolean;
        overlay_compatibility_hook: boolean;
        overlay_methods: number;
        hook: boolean;
        third_party_skus: unknown[];
        themes: string[];
        genres: never[];
        platforms: never[];
        platform_availability: never[];
        websites: never[];
        companies: never[];
        media: {
            icon: {
                type: string;
                value: string;
            } | undefined;
            cover: {
                type: string;
                value: string;
            } | undefined;
        };
        game_flags: number;
        content_classification: unknown;
    };
};
export {};
//# sourceMappingURL=games.d.ts.map