"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    oauth2: ["identify"],
    responses: {
        200: {
            body: "PrivateUser",
        },
    },
}), async (req, res) => {
    if (req.oauth2) {
        const user = await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: Object.fromEntries(schemas_1.PrivateUserProjection.map((i) => [i, true])),
            relations: { avatar_decoration: true, settings: true },
        });
        return res.json((0, util_1.oauth2User)(user, req.oauth2.scopes));
    }
    const user = await database_1.User.findOneOrFail({
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((i) => [i, true])),
        where: { id: req.user_id },
        relations: { avatar_decoration: true },
    });
    res.json({
        ...user.toPrivateUser(),
        authenticator_types: await (0, util_1.authenticatorTypes)(req.user_id),
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "UserModifySchema",
    allowUnverified: true,
    responses: {
        200: {
            body: "UserUpdateResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: Object.fromEntries([...schemas_1.PrivateUserProjection, "data", "recent_avatars"].map((i) => [i, true])), //TODO: cleanup
    });
    if (body.username !== undefined && body.username.trim() !== user.username)
        (0, IdentityModeration_1.assertIdentityNameAllowed)(body.username, "username", { user_id: user.id, username: user.username });
    (0, IdentityModeration_1.assertIdentityNameAllowed)(body.global_name, "global_name", { user_id: user.id, username: user.username });
    const publicBefore = JSON.stringify(user.toPublicUser());
    let newToken;
    let emailChanged = false;
    const checkPassword = async () => {
        if (!body.password)
            throw (0, util_2.FieldErrors)({
                password: {
                    code: "PASSWORD_DOES_NOT_MATCH",
                    message: req.t("auth:login.INVALID_PASSWORD"),
                },
            });
        if (user.data?.hash && !(await bcrypt_1.default.compare(body.password, user.data.hash)))
            throw (0, util_2.FieldErrors)({
                password: {
                    code: "PASSWORD_DOES_NOT_MATCH",
                    message: req.t("auth:login.INVALID_PASSWORD"),
                },
            });
    };
    if (body.avatar_id) {
        const recent = user.recent_avatars?.find((x) => x.id === body.avatar_id);
        if (!recent)
            throw (0, util_2.FieldErrors)({ avatar_id: { code: "UNKNOWN_AVATAR", message: "Unknown avatar" } });
        user.avatar = recent.storage_hash;
    }
    else if (body.avatar !== undefined) {
        const avatar = body.avatar ? await (0, util_2.handleFile)(`/avatars/${req.user_id}`, body.avatar) : null;
        Object.assign(user, { avatar });
        if (avatar)
            user.recent_avatars = [
                {
                    id: util_2.Snowflake.generate(),
                    storage_hash: avatar,
                    description: body.avatar_description ?? null,
                },
                ...(user.recent_avatars ?? []).filter((x) => x.storage_hash !== avatar),
            ].slice(0, 10);
    }
    if (body.banner !== undefined)
        Object.assign(user, {
            banner: body.banner ? await (0, util_2.handleFile)(`/banners/${req.user_id}`, body.banner) : null,
        });
    if (body.email && body.email !== user.email) {
        await checkPassword();
        if ((user.verified && user.email) || body.email_token)
            if (!body.email_token || !util_1.EmailChange.consumeToken(req.user_id, body.email_token))
                throw (0, util_2.FieldErrors)({
                    email_token: {
                        code: "INVALID_EMAIL_TOKEN",
                        message: "Invalid email verification token",
                    },
                });
        if (await database_1.User.findOne({ where: { email: body.email }, select: { id: true } }))
            throw (0, util_2.FieldErrors)({
                email: {
                    code: "EMAIL_ALREADY_REGISTERED",
                    message: req.t("auth:register.EMAIL_ALREADY_REGISTERED"),
                },
            });
        user.email = body.email;
        user.verified = false;
        emailChanged = true;
    }
    if (body.new_password) {
        await checkPassword();
        user.data.hash = await bcrypt_1.default.hash(body.new_password, 12);
        user.data.valid_tokens_since = new Date();
        await (0, util_1.revokeSessions)(user.id, req.session?.session_id);
        newToken = (await (0, util_2.generateToken)(user.id, false, undefined, req.session));
    }
    if (body.username && body.username !== user.username) {
        const username = body.username.trim();
        const { maxUsername } = util_2.Config.get().limits.user;
        if (username.replace(/\s/g, "").length < 2 || username.length > maxUsername)
            throw (0, util_2.FieldErrors)({
                username: {
                    code: "BASE_TYPE_BAD_LENGTH",
                    message: `Must be between 2 and ${maxUsername} in length.`,
                },
            });
        if (!user.bot)
            database_1.User.assertUsernameAllowed(username);
        await checkPassword();
        if (user.discriminator === "0") {
            util_1.Pomelo.validate(username);
            if (await util_1.Pomelo.taken(username, user.id))
                throw (0, util_2.FieldErrors)({
                    username: {
                        code: "USERNAME_ALREADY_TAKEN",
                        message: "Username is unavailable. Try adding numbers, letters, underscores _ , or periods.",
                    },
                });
        }
        else if (await database_1.User.findOne({
            where: { username, discriminator: body.discriminator || user.discriminator },
            select: { id: true },
        })) {
            const discriminator = await database_1.User.generateDiscriminator(username);
            if (!discriminator)
                throw (0, util_2.FieldErrors)({
                    username: {
                        code: "USERNAME_TOO_MANY_USERS",
                        message: req.t("auth:register.USERNAME_TOO_MANY_USERS"),
                    },
                });
            user.discriminator = discriminator;
        }
        user.username = username;
    }
    if (body.discriminator && body.discriminator !== user.discriminator) {
        if (!/^\d{4}$/.test(body.discriminator)) {
            throw (0, util_2.FieldErrors)({
                discriminator: {
                    code: "INVALID_DISCRIMINATOR",
                    message: "Discriminator must be 4 digits.",
                },
            });
        }
        if (await database_1.User.findOne({
            where: { discriminator: body.discriminator, username: user.username },
            select: { id: true },
        })) {
            throw (0, util_2.FieldErrors)({
                discriminator: {
                    code: "INVALID_DISCRIMINATOR",
                    message: "This discriminator is already in use.",
                },
            });
        }
        user.discriminator = body.discriminator;
    }
    if (body.global_name !== undefined) {
        user.global_name = body.global_name?.trim() || null;
    }
    if (body.bio !== undefined) {
        const { maxBio } = util_2.Config.get().limits.user;
        if (body.bio.length > maxBio) {
            throw (0, util_2.FieldErrors)({
                bio: {
                    code: "BIO_INVALID",
                    message: `Bio must be less than ${maxBio} in length`,
                },
            });
        }
        user.bio = body.bio;
    }
    if (body.accent_color !== undefined)
        Object.assign(user, { accent_color: body.accent_color });
    if (body.flags !== undefined) {
        const mutable = Number(schemas_1.UserFlags.FLAGS.PREMIUM_PROMO_DISMISSED | schemas_1.UserFlags.FLAGS.HAS_UNREAD_URGENT_MESSAGES);
        user.flags = (Number(user.flags) & ~mutable) | (body.flags & mutable);
    }
    if (body.display_name_font_id !== undefined || body.display_name_effect_id !== undefined || body.display_name_colors !== undefined) {
        const font_id = body.display_name_font_id !== undefined ? body.display_name_font_id : user.display_name_styles?.font_id;
        const effect_id = body.display_name_effect_id !== undefined ? body.display_name_effect_id : user.display_name_styles?.effect_id;
        const colors = body.display_name_colors !== undefined ? body.display_name_colors : user.display_name_styles?.colors;
        Object.assign(user, {
            display_name_styles: font_id == null && effect_id == null && !colors?.length ? null : { font_id: font_id ?? 0, effect_id: effect_id ?? 0, colors: colors ?? [] },
        });
    }
    const decorationSku = body.avatar_decoration_sku_id !== undefined ? body.avatar_decoration_sku_id : body.avatar_decoration_id;
    if (decorationSku !== undefined) {
        Object.assign(user, { avatar_decoration_data: null, avatar_decoration_id: null });
        if (decorationSku) {
            const catalogItem = await util_2.Collectibles.item(decorationSku, util_2.CollectibleItemType.AVATAR_DECORATION);
            if (catalogItem?.asset)
                user.avatar_decoration_data = {
                    asset: catalogItem.asset,
                    sku_id: catalogItem.sku_id,
                    expires_at: null,
                };
            else {
                const avatarDecoration = await database_1.AvatarDecoration.findOne({ where: { id: decorationSku } });
                if (!avatarDecoration)
                    throw (0, util_2.FieldErrors)({
                        avatar_decoration_sku_id: { code: "50057", message: "Invalid SKU" },
                    });
                if (!(await avatarDecoration.canUseAvatarDecoration(req.user_id)))
                    throw (0, util_2.FieldErrors)({
                        avatar_decoration_sku_id: {
                            code: "40018",
                            message: "You do not have access to this avatar decoration",
                        },
                    });
                user.avatar_decoration_id = decorationSku;
            }
        }
    }
    if (body.avatar_corner_radius !== undefined) {
        if (body.avatar_corner_radius !== null && !(0, util_2.isAvatarCornerRadius)(body.avatar_corner_radius))
            throw (0, util_2.FieldErrors)({
                avatar_corner_radius: {
                    code: "AVATAR_CORNER_RADIUS_INVALID",
                    message: `Avatar corner radius must be a whole number from 0 to ${util_2.AVATAR_CORNER_RADIUS_MAX}`,
                },
            });
        user.avatar_corner_radius = body.avatar_corner_radius;
    }
    if (body.nameplate_sku_id !== undefined) {
        if (!body.nameplate_sku_id)
            user.collectibles = { ...user.collectibles, nameplate: null };
        else {
            const nameplate = await util_2.Collectibles.item(body.nameplate_sku_id, util_2.CollectibleItemType.NAMEPLATE);
            if (!nameplate?.asset)
                throw (0, util_2.FieldErrors)({ nameplate_sku_id: { code: "50057", message: "Invalid SKU" } });
            user.collectibles = {
                ...user.collectibles,
                nameplate: {
                    asset: nameplate.asset,
                    sku_id: nameplate.sku_id,
                    label: nameplate.label ?? "",
                    palette: nameplate.palette ?? "",
                    expires_at: null,
                },
            };
        }
    }
    user.validate();
    await user.save();
    const updated = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((i) => [i, true])),
        relations: { avatar_decoration: true },
    });
    const data = {
        ...updated.toPrivateUser(),
        authenticator_types: await (0, util_1.authenticatorTypes)(req.user_id),
    };
    await (0, util_2.emitEvent)({
        event: "USER_UPDATE",
        user_id: req.user_id,
        data,
    });
    if (JSON.stringify(user.toPublicUser()) !== publicBefore)
        await (0, util_2.broadcastUserUpdate)(req.user_id);
    if (body.username !== undefined || body.global_name !== undefined)
        await (0, util_1.checkProfileAcrossGuilds)(req.user_id).catch((e) => console.error("[AutoMod] profile check failed", e));
    if (emailChanged)
        await (0, util_2.emitRequiredAction)(req.user_id);
    if (emailChanged && updated.email)
        await util_2.Email.sendVerifyEmail(updated, updated.email).catch((e) => console.error(`[Email] failed to send verification email to ${updated.id}`, e));
    res.json(newToken ? { ...data, token: newToken } : data);
});
exports.default = router;
//# sourceMappingURL=index.js.map