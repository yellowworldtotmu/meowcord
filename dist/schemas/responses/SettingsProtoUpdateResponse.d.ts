import { JsonValue } from "@protobuf-ts/runtime";
export interface SettingsProtoResponse {
    settings: string;
}
export interface SettingsProtoUpdateResponse extends SettingsProtoResponse {
    out_of_date?: boolean;
}
export interface SettingsProtoJsonResponse {
    settings: JsonValue;
}
export interface SettingsProtoUpdateJsonResponse extends SettingsProtoJsonResponse {
    out_of_date?: boolean;
}
//# sourceMappingURL=SettingsProtoUpdateResponse.d.ts.map