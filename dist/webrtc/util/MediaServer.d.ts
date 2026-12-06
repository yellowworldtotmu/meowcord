import type { SignalingDelegate } from "@spacebarchat/spacebar-webrtc-types";
export declare let mediaServer: SignalingDelegate;
export declare const WRTC_PUBLIC_IP: string;
export declare const WRTC_PORT_MIN: number;
export declare const WRTC_PORT_MAX: number;
export declare const loadWebRtcLibrary: () => Promise<void>;
export declare const generateSsrc: () => number;
//# sourceMappingURL=MediaServer.d.ts.map