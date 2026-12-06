import type { GifsResponse, GifTrendingCategory } from "@spacebar/schemas";
import type { IGifProvider } from "../IGifProvider";
export default class TenorGifProvider implements IGifProvider {
    id: string;
    available: boolean;
    private key;
    private trendingGifs;
    private trendingCategories;
    private cached;
    init(): Promise<void>;
    private request;
    private convert;
    search(query: {
        q: string;
        limit?: number;
        media_format: string;
        locale: string;
    }): Promise<GifsResponse>;
    getTrendingGifs(query: {
        media_format: string;
        locale: string;
    }): Promise<GifsResponse>;
    getTrendingCategories(query: {
        locale: string;
    }): Promise<GifTrendingCategory[]>;
    suggest(query: {
        q: string;
        limit: number;
        locale: string;
    }): Promise<string[]>;
}
//# sourceMappingURL=TenorGifProvider.d.ts.map