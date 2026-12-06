export declare enum GifMediaTypes {
    gif = 0,
    mediumgif = 1,
    tinygif = 2,
    nanogif = 3,
    mp4 = 4,
    loopedmp4 = 5,
    tinymp4 = 6,
    nanomp4 = 7,
    webm = 8,
    tinywebm = 9,
    nanowebm = 10
}
export interface GifResponse {
    id: string;
    title: string;
    url: string;
    src: string;
    gif_src: string;
    width: number;
    height: number;
    preview: string;
}
export interface GifTrendingCategory {
    name: string;
    src: string;
}
export interface TrendingGifsResponse {
    categories: GifTrendingCategory[];
    gifs: GifResponse[];
}
export type GifsResponse = GifResponse[];
//# sourceMappingURL=Gifs.d.ts.map