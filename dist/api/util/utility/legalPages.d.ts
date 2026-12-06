declare const PAGES: {
    terms: {
        title: string;
        url: () => string | null;
    };
    privacy: {
        title: string;
        url: () => string | null;
    };
    guidelines: {
        title: string;
        url: () => string | null;
    };
};
export declare const legalPageRouter: (kind: keyof typeof PAGES) => import("express-serve-static-core").Router;
export {};
//# sourceMappingURL=legalPages.d.ts.map