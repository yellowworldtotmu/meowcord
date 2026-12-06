import { WebSocket, Payload } from "@spacebar/gateway";
export type OPCodeHandler = (this: WebSocket, data: Payload) => unknown;
declare const _default: {
    [key: number]: OPCodeHandler;
};
export default _default;
//# sourceMappingURL=index.d.ts.map