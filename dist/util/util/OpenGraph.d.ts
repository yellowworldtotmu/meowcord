import { Request } from "express";
export type OpenGraphPage = {
    title: string;
    description: string;
    url: string;
    image?: string;
    imageSize?: number;
};
export declare const requestOrigin: (req: Request) => string;
export declare const instanceDescription: () => string;
export declare const instancePage: () => OpenGraphPage;
export declare const openGraphTags: (origin: string, { title, description, url, image, imageSize }: OpenGraphPage) => string;
//# sourceMappingURL=OpenGraph.d.ts.map