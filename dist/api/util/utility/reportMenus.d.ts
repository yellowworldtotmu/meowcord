import { type CreateReportSchema } from "@spacebar/schemas";
type LocalReportNode = {
    id: number;
    key: string;
    header: string;
    subheader: string;
    children: [string, number][];
    elements: {
        name: string;
        type: string;
        data: null;
        should_submit_data: boolean;
        skip_if_unlocalized: boolean;
        is_localized: boolean;
    }[];
    button?: {
        type: "submit" | "done" | "cancel";
        target: null;
    };
    is_multi_select_required: boolean;
    is_auto_submit: boolean;
};
export type LocalReportMenu = {
    name: string;
    version: string;
    variant: string;
    postback_url: string;
    root_node_id: number;
    success_node_id: number;
    fail_node_id: number;
    nodes: Record<number, LocalReportNode>;
};
export declare const getReportingMenu: (type: string) => LocalReportMenu | undefined;
export declare function validateReportMenu(body: CreateReportSchema, menu: LocalReportMenu): void;
export {};
//# sourceMappingURL=reportMenus.d.ts.map