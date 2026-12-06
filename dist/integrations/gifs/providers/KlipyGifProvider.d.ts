import type { GifsResponse, GifTrendingCategory } from "@spacebar/schemas";
import type { IGifProvider } from "../IGifProvider";
export default class KlipyGifProvider implements IGifProvider {
    #private;
    id: string;
    available: boolean;
    init(): Promise<void>;
    search(query: {
        q: string;
        limit?: number;
        media_format: string;
        locale: string;
    }): Promise<GifsResponse>;
    getTrendingCategories(query: {
        locale: string;
    }): Promise<GifTrendingCategory[]>;
    getTrendingGifs(query: {
        media_format: string;
        locale: string;
    }): Promise<GifsResponse>;
    private convertGifResult;
}
//# sourceMappingURL=KlipyGifProvider.d.ts.map