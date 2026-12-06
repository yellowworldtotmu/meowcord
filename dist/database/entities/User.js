"use strict";
var User_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const tslib_1 = require("tslib");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const AvatarCornerRadius_1 = require("@spacebar/util/util/AvatarCornerRadius");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const extensions_1 = require("@spacebar/extensions");
const BaseClass_1 = require("./BaseClass");
const Sql_1 = require("../Sql");
const AvatarDecoration_1 = require("./AvatarDecoration");
const Channel_1 = require("./Channel");
const ConnectedAccount_1 = require("./ConnectedAccount");
const Member_1 = require("./Member");
const Relationship_1 = require("./Relationship");
const SecurityKey_1 = require("./SecurityKey");
const Session_1 = require("./Session");
const UserSettings_1 = require("./UserSettings");
const schemas_1 = require("@spacebar/schemas");
const Decorators_1 = require("@spacebar/util/util/Decorators");
let User = User_1 = class User extends BaseClass_1.BaseClass {
    username; // username max length 32, min 2 (should be configurable)
    discriminator; // opaque string: 4 digits on discord.com
    global_name;
    avatar; // hash of the user avatar
    accent_color; // banner color of user
    banner; // hash of the user banner
    // TODO: Separate `User` and `UserProfile` models
    // puyo: changed from [number, number] because it breaks openapi
    theme_colors;
    pronouns;
    phone; // phone number of the user
    desktop = false; // if the user has desktop app installed
    mobile = false; // if the user has mobile app installed
    premium; // if user bought individual premium
    premium_type; // individual premium level
    bot = false; // if user is bot
    bio = ""; // short description of the user
    system = false; // shouldn't be used, the api sends this field type true, if the generated message comes from a system generated author
    nsfw_allowed = true; // if the user can do age-restricted actions (NSFW channels/guilds/commands) // TODO: depending on age
    mfa_enabled = false; // if multi factor authentication is enabled
    webauthn_enabled = false; // if webauthn multi factor authentication is enabled
    totp_secret = "";
    totp_last_ticket = "";
    created_at; // registration date
    premium_since; // premium date
    verified; // email is verified
    disabled = false; // if the account is disabled
    deleted = false; // if the user was deleted
    hide_premium_badge = false; // admin-controlled: keeps premium, just leaves the badge off their profile
    // staff override for the account standing page (AccountStandingState); null works it out from violations
    account_standing;
    suspended_until;
    join_reason;
    join_status;
    email; // email of the user
    flags = 0; // UserFlags // TODO: generate
    public_flags = 0;
    purchased_flags = 0;
    premium_usage_flags = 0;
    rights;
    sessions;
    relationships;
    connected_accounts;
    data;
    fingerprints = []; // array of fingerprints -> used to prevent multiple accounts
    registration_ip;
    settings;
    security_keys;
    badge_ids;
    avatar_decoration_data;
    display_name_styles;
    collectibles;
    primary_guild;
    profile_collectibles;
    recent_avatars;
    account_preferences;
    private_channel_settings;
    pride_badges;
    profile_widgets;
    avatar_corner_radius;
    avatar_decoration;
    avatar_decoration_id;
    federated_instance;
    remote_badges;
    applyPremiumDefaults() {
        const { premium, premiumType } = util_1.Config.get().defaults.user;
        if (!premium || this.bot || this.premium_type === undefined || this.premium_type >= premiumType)
            return;
        // the instance's own system accounts (official, appeals) never get premium
        if (this.system || BigInt(this.flags ?? 0) & schemas_1.UserFlags.FLAGS.SYSTEM)
            return;
        this.premium_type = premiumType;
        if (this.premium !== undefined)
            this.premium = true;
        this.premium_since ??= this.created_at;
    }
    // TODO: I don't like this method?
    validate() {
        if (this.discriminator && this.discriminator !== "0") {
            const discrim = Number(this.discriminator);
            if (isNaN(discrim) || !Number.isInteger(discrim) || discrim <= 0 || discrim >= 10000)
                throw (0, util_1.FieldErrors)({
                    discriminator: {
                        message: "Discriminator must be a number.",
                        code: "DISCRIMINATOR_INVALID",
                    },
                });
            this.discriminator = discrim.toString().padStart(4, "0");
        }
    }
    toPublicUser() {
        this.clean_data();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const user = {};
        schemas_1.PublicUserProjection.forEach((x) => {
            user[x] = this[x];
        });
        if (this.avatar_decoration)
            user.avatar_decoration_data = this.avatar_decoration.toJSON();
        return (0, AvatarCornerRadius_1.withAvatarCornerRadius)(user, this.avatar_corner_radius);
    }
    toPartialUser() {
        return {
            id: this.id,
            username: this.username,
            discriminator: this.discriminator,
            global_name: this.global_name ?? null,
            avatar: this.avatar ?? null,
            avatar_decoration_data: this.avatar_decoration
                ? {
                    ...this.avatar_decoration?.toJSON(),
                    ...this.avatar_decoration_data,
                }
                : (this.avatar_decoration_data ?? null),
            collectibles: this.collectibles ?? null,
            display_name_styles: this.display_name_styles ?? null,
            primary_guild: this.primary_guild ?? null,
            bot: this.bot,
            system: this.system,
            banner: this.banner,
            accent_color: this.accent_color,
            public_flags: Number(this.public_flags),
            ...((0, AvatarCornerRadius_1.readAvatarCornerRadius)(this.avatar_corner_radius) !== null && { avatar_corner_radius: this.avatar_corner_radius }),
        };
    }
    toPrivateUser(extraFields = []) {
        this.clean_data();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const user = {};
        [...schemas_1.PrivateUserProjection, ...extraFields].forEach((x) => {
            user[x] = this[x];
        });
        if (this.avatar_decoration)
            user.avatar_decoration_data = this.avatar_decoration.toJSON();
        user.nsfw_allowed = true;
        user.age_verification_status = 3;
        return (0, AvatarCornerRadius_1.withAvatarCornerRadius)(user, this.avatar_corner_radius, true);
    }
    static async setAccountPreferences(id, values) {
        const entries = Object.entries(values).filter(([, value]) => value !== undefined);
        if (!entries.length)
            return;
        if (User_1.getRepository().manager.connection.options.type === "postgres") {
            await User_1.query(`UPDATE users SET account_preferences = COALESCE(account_preferences, '{}'::jsonb) || $1::jsonb WHERE id = $2`, [
                JSON.stringify(Object.fromEntries(entries)),
                id,
            ]);
            return;
        }
        await User_1.query(`UPDATE users SET account_preferences = json_set(COALESCE(account_preferences, '{}'), ${entries.map(() => "?, json(?)").join(", ")}) WHERE id = ?`, [
            ...entries.flatMap(([key, value]) => [`$.${key}`, JSON.stringify(value)]),
            id,
        ]);
    }
    static async setHarvest(id, harvest, replacing) {
        const postgres = User_1.getRepository().manager.connection.options.type === "postgres";
        const field = (key) => (postgres ? `account_preferences->'harvest'->>'${key}'` : `CAST(json_extract(account_preferences, '$.harvest.${key}') AS text)`);
        const condition = "harvest_id" in replacing
            ? `${field("harvest_id")} = $3`
            : `NOT (COALESCE(${field("status")}, '') IN ('0', '1') AND COALESCE(${field("updated_at")}, '') > $3) AND COALESCE(${field("harvest_id")}, '') = $4`;
        const merged = postgres
            ? `COALESCE(account_preferences, '{}'::jsonb) || jsonb_build_object('harvest', CAST($1 AS jsonb))`
            : `json_set(COALESCE(account_preferences, '{}'), '$.harvest', json($1))`;
        const rows = (await User_1.query((0, Sql_1.sqlReturning)(`UPDATE users SET account_preferences = ${merged} WHERE id = $2 AND ${condition} RETURNING id`), "harvest_id" in replacing ? [JSON.stringify(harvest), id, replacing.harvest_id] : [JSON.stringify(harvest), id, replacing.pending_since, replacing.previous_id ?? ""]));
        return rows.length > 0;
    }
    static async getPublicUser(user_id) {
        const user = await User_1.findOneOrFail({
            where: { id: user_id },
            select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])), // TODO: clean up
        });
        return user.toPublicUser();
    }
    static async generateDiscriminator(username) {
        if (util_1.Config.get().register.incrementingDiscriminators) {
            // discriminator will be incrementally generated
            // First we need to figure out the currently highest discrimnator for the given username and then increment it
            const users = await User_1.find({
                where: { username },
                select: { discriminator: true },
            });
            const highestDiscriminator = Math.max(0, ...users.map((u) => Number(u.discriminator)));
            const discriminator = highestDiscriminator + 1;
            if (discriminator >= 10000) {
                return undefined;
            }
            return discriminator.toString().padStart(4, "0");
        }
        else {
            // discriminator will be randomly generated
            // randomly generates a discriminator between 1 and 9999 and checks max five times if it already exists
            // TODO: is there any better way to generate a random discriminator only once, without checking if it already exists in the database?
            const takenDiscriminators = (await User_1.find({ where: { username }, select: { discriminator: true } })).map((x) => x.discriminator);
            if (takenDiscriminators.length >= 9999)
                return undefined;
            for (let tries = 0; tries < 15; tries++) {
                const discriminator = extensions_1.Random.nextInt(1, 9999).toString().padStart(4, "0");
                if (!takenDiscriminators.includes(discriminator))
                    return discriminator;
            }
            return undefined;
        }
    }
    static isValidPomeloUsername(username) {
        return /^[a-z0-9_.]{2,32}$/i.test(username) && !username.includes("..");
    }
    static loginWhere(login) {
        const tag = login.match(/^(.+)#(\d{4})$/);
        return [
            { phone: login, federated_instance: (0, typeorm_1.IsNull)() },
            { email: login, federated_instance: (0, typeorm_1.IsNull)() },
            {
                username: (0, typeorm_1.ILike)((tag?.[1] ?? login).replace(/[\\%_]/g, "\\$&")),
                discriminator: tag?.[2] ?? "0",
                bot: false,
                federated_instance: (0, typeorm_1.IsNull)(),
            },
        ];
    }
    static isUsernameBlacklisted(username) {
        const name = username.trim().toLowerCase();
        return (util_1.Config.get().register.blacklistedUsernames ?? []).some((entry) => {
            const pattern = entry.trim().toLowerCase();
            if (!pattern)
                return false;
            if (!pattern.includes("*"))
                return pattern === name;
            return new RegExp(`^${pattern
                .split("*")
                .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
                .join(".*")}$`).test(name);
        });
    }
    /** Throws the error the client shows under the username field when the instance has blacklisted the name. */
    static assertUsernameAllowed(username) {
        (0, IdentityModeration_1.assertIdentityNameAllowed)(username);
        if (User_1.isUsernameBlacklisted(username))
            throw (0, util_1.FieldErrors)({
                username: {
                    code: "USERNAME_BLACKLISTED",
                    message: `Cannot use '${username.trim()}'. This username is blacklisted from registering.`,
                },
            });
    }
    static async isUsernameTaken(username, exceptUserId) {
        const query = User_1.createQueryBuilder("u").where("LOWER(u.username) = LOWER(:username)", { username }).andWhere("u.bot = false");
        if (exceptUserId)
            query.andWhere("u.id != :id", { id: exceptUserId });
        return (await query.getCount()) > 0;
    }
    static async suggestUsername(source, exceptUserId) {
        const base = source
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[^a-z0-9_.]/g, "")
            .replace(/\.{2,}/g, ".")
            .slice(0, 26) || "user";
        const padded = base.length < 2 ? `${base}_` : base;
        if (!(await User_1.isUsernameTaken(padded, exceptUserId)))
            return padded;
        for (let tries = 0; tries < 20; tries++) {
            const candidate = `${padded}${extensions_1.Random.nextInt(0, 9999).toString().padStart(4, "0")}`;
            if (!(await User_1.isUsernameTaken(candidate, exceptUserId)))
                return candidate;
        }
        return `${padded}${Date.now().toString(36)}`;
    }
    get tag() {
        return this.discriminator === "0" ? this.username : `${this.username}#${this.discriminator}`;
    }
    static async register({ email, username, password, id, req, bot, global_name, pride_badges, registration_ip, }) {
        const totalSw = extensions_1.Stopwatch.startNew();
        const incSw = extensions_1.Stopwatch.startNew();
        const logTrace = (...data) => {
            if (process.env.LOG_VERBOSE_TRACES !== "true")
                return;
            console.log("[User.register]", ...data, `[${totalSw.elapsed().toString()} (+${incSw.getElapsedAndReset().totalMilliseconds}ms)]`);
        };
        // trim special utf8 control characters -> Backspace, Newline, ...
        username = (0, extensions_1.trimSpecial)(username);
        (0, UserFieldCaps_1.assertMaxLength)("global_name", global_name, UserFieldCaps_1.UserFieldCaps.globalName);
        (0, IdentityModeration_1.assertIdentityNameAllowed)(username);
        (0, IdentityModeration_1.assertIdentityNameAllowed)(global_name, "global_name");
        if (!bot)
            User_1.assertUsernameAllowed(username);
        if (!bot && (await User_1.isUsernameTaken(username)))
            throw (0, util_1.FieldErrors)({
                username: {
                    code: "USERNAME_ALREADY_TAKEN",
                    message: "Username is unavailable. Try adding numbers, letters, underscores _ , or periods.",
                },
            });
        const discriminator = bot ? await User_1.generateDiscriminator(username) : "0";
        if (!discriminator) {
            // We've failed to generate a valid and unused discriminator
            throw (0, util_1.FieldErrors)({
                username: {
                    code: "USERNAME_TOO_MANY_USERS",
                    message: req?.t("auth:register.USERNAME_TOO_MANY_USERS") || "",
                },
            });
        }
        logTrace("Generate discriminator");
        // TODO: save date_of_birth
        // apparently discord doesn't save the date of birth and just calculate if nsfw is allowed
        // if nsfw_allowed is null/undefined it'll require date_of_birth to set it to true/false
        const language = req?.language === "en" ? "en-US" : req?.language || "en-US";
        const settings = UserSettings_1.UserSettings.create({
            locale: language,
        });
        const user = User_1.create({
            username: username,
            discriminator,
            global_name: global_name?.trim() || null,
            id: id || util_1.Snowflake.generate(),
            email: email,
            data: {
                hash: password,
                valid_tokens_since: new Date(),
            },
            settings: settings,
            premium_since: util_1.Config.get().defaults.user.premium ? new Date() : undefined,
            rights: util_1.Config.get().register.defaultRights,
            premium: util_1.Config.get().defaults.user.premium ?? false,
            premium_type: util_1.Config.get().defaults.user.premiumType ?? 0,
            verified: util_1.Config.get().defaults.user.verified ?? true,
            created_at: new Date(),
            bot: !!bot,
            pride_badges: [...new Set(pride_badges ?? [])],
            registration_ip: registration_ip ?? null,
        });
        user.validate();
        logTrace("Generate/validate user");
        await Promise.all([user.save(), settings.save()]);
        logTrace("Save user");
        // send verification email if users aren't verified by default and we have an email
        if (!util_1.Config.get().defaults.user.verified && email) {
            await util_1.Email.sendVerifyEmail(user, email).catch((e) => {
                console.error(`Failed to send verification email to ${user.tag}: ${e}`);
            });
            logTrace("Send verify email");
        }
        const { autoJoin } = util_1.Config.get().guild;
        if (autoJoin.enabled && autoJoin.guilds.length > 0 && !(bot && !autoJoin.bots)) {
            await Promise.all(autoJoin.guilds.map((guild) => Member_1.Member.addToGuild(user.id, guild, true).catch((e) => console.error("[Autojoin]", e))));
            logTrace("Autojoin", autoJoin.guilds.length, "guilds");
        }
        return user;
    }
    async getDmChannelWith(user_id) {
        const qry = await Channel_1.Channel.getRepository()
            .createQueryBuilder()
            .innerJoin("Channel.recipients", "rcp")
            .where("Channel.type = :type", { type: schemas_1.ChannelType.DM })
            .andWhere("rcp.user_id IN (:...user_ids)", { user_ids: [this.id, user_id] })
            .groupBy("Channel.id")
            .having("COUNT(rcp.user_id) = 2")
            .getMany();
        // Emma [it/its]@Rory&: is this technically a bug, or am I being too over-cautious?
        if (qry.length > 1) {
            console.warn(`[WARN] User(${this.id})#getDmChannel(${user_id}) returned multiple channels:`);
            for (const channel of qry) {
                console.warn(JSON.stringify(channel));
            }
            throw new Error("Array contains more than one matching element");
        }
        return qry[0];
    }
    async getDmChannels() {
        const qry = await Channel_1.Channel.getRepository()
            .createQueryBuilder("channel")
            .leftJoinAndSelect("channel.recipients", "rcp")
            .where("channel.type = :type", { type: schemas_1.ChannelType.DM })
            .andWhere("rcp.user_id = :user_id", { user_id: this.id })
            .groupBy("channel.id")
            .addGroupBy("rcp.id")
            .having("COUNT(rcp.id) = 2")
            .getMany();
        return qry;
    }
};
exports.User = User;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], User.prototype, "username", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], User.prototype, "discriminator", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "global_name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "avatar", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], User.prototype, "accent_color", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "banner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int4", array: true }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "theme_colors", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "pronouns", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, select: false, type: String }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "phone", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "desktop", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "mobile", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "premium", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], User.prototype, "premium_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "bot", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], User.prototype, "bio", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "system", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "nsfw_allowed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "mfa_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false, default: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "webauthn_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false, nullable: true }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "totp_secret", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, select: false }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "totp_last_ticket", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], User.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Date)
], User.prototype, "premium_since", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "verified", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "disabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "deleted", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], User.prototype, "hide_premium_badge", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "account_standing", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "suspended_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "join_reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "join_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, select: false }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "email", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    Decorators_1.JsonNumber,
    tslib_1.__metadata("design:type", Number)
], User.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    Decorators_1.JsonNumber,
    tslib_1.__metadata("design:type", Number)
], User.prototype, "public_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    Decorators_1.JsonNumber,
    tslib_1.__metadata("design:type", Number)
], User.prototype, "purchased_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], User.prototype, "premium_usage_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    Decorators_1.JsonNumber,
    tslib_1.__metadata("design:type", String)
], User.prototype, "rights", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Session_1.Session, (session) => session.user),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "sessions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "relationship_ids", foreignKeyConstraintName: "FK_user_relationship_ids" }),
    (0, typeorm_1.OneToMany)(() => Relationship_1.Relationship, (relationship) => relationship.from, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "relationships", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "connected_account_ids",
        foreignKeyConstraintName: "FK_user_connected_account_ids",
    }),
    (0, typeorm_1.OneToMany)(() => ConnectedAccount_1.ConnectedAccount, (account) => account.user, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "connected_accounts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", array: true, select: false }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "fingerprints", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_users_registration_ip"),
    (0, typeorm_1.Column)({ type: String, nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "registration_ip", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToOne)(() => UserSettings_1.UserSettings, {
        cascade: true,
        orphanedRowAction: "delete",
        nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ foreignKeyConstraintName: "FK_user_settings_index" }),
    tslib_1.__metadata("design:type", UserSettings_1.UserSettings)
], User.prototype, "settings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => SecurityKey_1.SecurityKey, (key) => key.user),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "security_keys", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true, nullable: true }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "badge_ids", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "avatar_decoration_data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "display_name_styles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "collectibles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "primary_guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "profile_collectibles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "recent_avatars", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "account_preferences", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "private_channel_settings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", array: true, default: "{}", select: false }),
    tslib_1.__metadata("design:type", Array)
], User.prototype, "pride_badges", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "profile_widgets", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "avatar_corner_radius", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "avatar_decoration_id",
        foreignKeyConstraintName: "FK_user_avatar_decoration_id",
    }),
    (0, typeorm_1.OneToOne)(() => AvatarDecoration_1.AvatarDecoration, { onDelete: "SET NULL", nullable: true }),
    tslib_1.__metadata("design:type", AvatarDecoration_1.AvatarDecoration)
], User.prototype, "avatar_decoration", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], User.prototype, "avatar_decoration_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "federated_instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], User.prototype, "remote_badges", void 0);
tslib_1.__decorate([
    (0, typeorm_1.AfterLoad)(),
    tslib_1.__metadata("design:type", Function),
    tslib_1.__metadata("design:paramtypes", []),
    tslib_1.__metadata("design:returntype", void 0)
], User.prototype, "applyPremiumDefaults", null);
exports.User = User = User_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "users",
    })
], User);
//# sourceMappingURL=User.js.map