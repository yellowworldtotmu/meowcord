"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivateSessionProjection = exports.Session = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const typeorm_1 = require("typeorm");
const extensions_1 = require("@spacebar/extensions");
const networking_1 = require("@spacebar/util/util/networking");
const User_1 = require("./User");
const BaseClass_1 = require("./BaseClass");
let Session = class Session extends BaseClass_1.BaseClassWithoutId {
    session_id = extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 10);
    user_id;
    user;
    activities;
    client_info;
    client_status;
    status;
    is_admin_session;
    created_at;
    last_seen;
    last_seen_ip;
    last_seen_location;
    last_seen_location_info;
    session_nickname;
    getPublicStatus() {
        return this.status === "invisible" ? "offline" : this.status;
    }
    getDiscordDeviceInfo() {
        return {
            id_hash: node_crypto_1.default.createHash("sha256").update(this.session_id).digest("hex"),
            approx_last_used_time: (this.last_seen ?? this.created_at ?? new Date()).toISOString(),
            client_info: {
                os: this.client_info?.os,
                platform: [this.client_info?.browser ?? this.client_info?.platform, this.client_info?.version, this.session_nickname && `(${this.session_nickname})`]
                    .filter(Boolean)
                    .join(" ") || undefined,
                location: this.last_seen_location,
            },
        };
    }
    getExtendedDeviceInfo() {
        return {
            id: this.session_id,
            id_hash: node_crypto_1.default.createHash("sha256").update(this.session_id).digest("hex"),
            status: this.status,
            activities: this.activities,
            client_status: this.client_status,
            approx_last_used_time: (this.last_seen ?? this.created_at ?? new Date()).toISOString(),
            client_info: {
                ...(this.client_info ?? {}),
                location: this.last_seen_location,
            },
            last_seen: this.last_seen,
            last_seen_ip: this.last_seen_ip,
            last_seen_location: this.last_seen_location,
            last_seen_location_info: this.last_seen_location_info,
        };
    }
    toPrivateGatewayDeviceInfo() {
        // TODO: ... or has `show_current_game` privacy setting enabled - except spotify (always visible)
        const hasPrivateActivities = this.status == "offline" || this.status == "invisible";
        const inactiveTreshold = new extensions_1.DateBuilder(new Date(0)).addMinutes(5).buildTimestamp();
        return {
            session_id: this.session_id,
            client_info: {
                client: this.client_info?.platform ?? "",
                os: this.client_info?.os ?? "",
                version: this.client_info?.version ?? 0,
            },
            status: this.status,
            activities: hasPrivateActivities ? [] : this.activities,
            hidden_activities: hasPrivateActivities ? this.activities : [],
            active: extensions_1.TimeSpan.fromDates(this.last_seen?.getTime() ?? 0, new Date().getTime()).totalMillis < inactiveTreshold,
        };
    }
    async updateIpInfo() {
        const ipInfo = await networking_1.IpDataClient.getIpInfo(this.last_seen_ip);
        if (ipInfo?.ip) {
            this.last_seen_location = `${ipInfo.emoji_flag} ${ipInfo.postal} ${ipInfo.city}, ${ipInfo.region}, ${ipInfo.country_name}`;
            this.last_seen_location_info = {
                is_eu: ipInfo.is_eu,
                city: ipInfo.city,
                region: ipInfo.region,
                region_code: ipInfo.region_code,
                country_name: ipInfo.country_name,
                country_code: ipInfo.country_code,
                continent_name: ipInfo.continent_name,
                continent_code: ipInfo.continent_code,
                latitude: ipInfo.latitude,
                longitude: ipInfo.longitude,
                postal: ipInfo.postal,
                calling_code: ipInfo.calling_code,
                flag: ipInfo.flag,
                emoji_flag: ipInfo.emoji_flag,
                emoji_unicode: ipInfo.emoji_unicode,
            };
        }
    }
};
exports.Session = Session;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ nullable: false }),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "session_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)({}),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_session_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Session.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: "[]" }),
    tslib_1.__metadata("design:type", Array)
], Session.prototype, "activities", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], Session.prototype, "client_info", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], Session.prototype, "client_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: false, type: String }),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Session.prototype, "is_admin_session", void 0);
tslib_1.__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: Date }),
    tslib_1.__metadata("design:type", Date)
], Session.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: Date }),
    tslib_1.__metadata("design:type", Date)
], Session.prototype, "last_seen", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_sessions_last_seen_ip"),
    (0, typeorm_1.Column)({ nullable: true, type: String }),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "last_seen_ip", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: String }),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "last_seen_location", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], Session.prototype, "last_seen_location_info", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: String }),
    tslib_1.__metadata("design:type", String)
], Session.prototype, "session_nickname", void 0);
exports.Session = Session = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "sessions",
    })
], Session);
exports.PrivateSessionProjection = ["user_id", "session_id", "activities", "client_info", "status"];
//# sourceMappingURL=Session.js.map