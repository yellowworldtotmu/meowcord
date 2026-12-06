export interface VoiceHealthSnapshot {
    enabled: boolean;
    library: string | null;
    reason?: string;
    started_at?: string;
    listen?: string;
    sfu?: {
        connected: boolean;
        socket: string;
        managed: boolean;
        pid: number | null;
        restarts: number;
        last_exit_code: number | null;
        last_exit_at: string | null;
        ping_ms: number | null;
        ping_error: string | null;
        public_ip: string;
        udp_port: number;
    };
    rooms?: number;
    clients?: number;
    connected_clients?: number;
    dave_sessions?: number;
}
export declare const VoiceHealth: {
    register(fn: () => Promise<VoiceHealthSnapshot>): void;
    snapshot(): Promise<VoiceHealthSnapshot | null>;
};
//# sourceMappingURL=VoiceHealth.d.ts.map