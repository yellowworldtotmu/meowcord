"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const LoadingScreen_1 = require("@spacebar/util/util/LoadingScreen");
const node_net_1 = require("node:net");
const router = (0, express_1.Router)({ mergeParams: true });
const pickRate = ({ count, window }) => ({ count, window });
const pickSettings = () => {
    const { general, client, register, login, passwordReset, security, limits, guild, externalRequests, user, defaults } = util_2.Config.get();
    const { captcha } = security;
    return {
        user: { identityBlockedTerms: user.identityBlockedTerms },
        general: {
            instanceName: general.instanceName,
            instanceDescription: general.instanceDescription,
            image: general.image,
            frontPage: general.frontPage,
            tosPage: general.tosPage,
            privacyPage: general.privacyPage,
            guidelinesPage: general.guidelinesPage,
            correspondenceEmail: general.correspondenceEmail,
            correspondenceUserID: general.correspondenceUserID,
        },
        client: {
            instanceName: client.instanceName,
            icon: client.icon,
            logo: client.logo,
            helpUrl: client.helpUrl,
            activityApplicationHost: client.activityApplicationHost,
            loadingTips: client.loadingTips,
            loadingSvg: client.loadingSvg,
        },
        register: {
            disabled: register.disabled,
            allowNewRegistration: register.allowNewRegistration,
            requireInvite: register.requireInvite,
            guestsRequireInvite: register.guestsRequireInvite,
            instanceInvites: { ...(0, util_1.inviteSettings)() },
            requireCaptcha: register.requireCaptcha,
            allowMultipleAccounts: register.allowMultipleAccounts,
            incrementingDiscriminators: register.incrementingDiscriminators,
            blacklistedUsernames: register.blacklistedUsernames ?? [],
            email: { required: register.email.required },
            dateOfBirth: { minimum: register.dateOfBirth.minimum },
            password: {
                minLength: register.password.minLength,
                minNumbers: register.password.minNumbers,
                minUpperCase: register.password.minUpperCase,
                minSymbols: register.password.minSymbols,
            },
        },
        login: { requireCaptcha: login.requireCaptcha, requireVerification: login.requireVerification },
        defaults: { user: { verified: defaults.user.verified } },
        passwordReset: { requireCaptcha: passwordReset.requireCaptcha },
        captcha: {
            capMode: captcha.capMode,
            enabled: captcha.enabled,
            sitekey: captcha.sitekey,
            instance: captcha.instance,
            secret_set: !!captcha.secret,
            active: (0, util_1.captchaEnabled)(),
            blockAutomatedBrowsers: captcha.blockAutomatedBrowsers !== false,
            challenges: Object.fromEntries(["register", "login", "password_reset"].map((context) => {
                const { challengeCount, challengeSize, challengeDifficulty } = (0, util_1.capChallengeParameters)(context);
                return [context === "password_reset" ? "passwordReset" : context, { count: challengeCount, size: challengeSize, difficulty: challengeDifficulty }];
            })),
        },
        network: {
            forwardedFor: security.forwardedFor ?? "",
            trustedProxies: typeof security.trustedProxies === "string" ? security.trustedProxies : "",
        },
        rate: {
            enabled: limits.rate.enabled,
            ip: pickRate(limits.rate.ip),
            global: pickRate(limits.rate.global),
            error: pickRate(limits.rate.error),
            login: pickRate(limits.rate.routes.auth.login),
            register: pickRate(limits.rate.routes.auth.register),
        },
        externalRequests: { ...externalRequests },
        e2ee: { ...limits.e2ee },
        limits: {
            user: { ...limits.user },
            guild: { ...limits.guild },
            message: { ...limits.message },
            channel: { ...limits.channel },
        },
        guild: {
            defaultFeatures: guild.defaultFeatures,
            publicThreadsInvitable: guild.publicThreadsInvitable,
            discovery: { hideJoinedGuilds: guild.discovery.hideJoinedGuilds },
        },
    };
};
const assertVerificationRequiresEmail = (body) => {
    const { login, register } = util_2.Config.get();
    if (!(body.login?.requireVerification ?? login.requireVerification))
        return;
    if (!(body.register?.email?.required ?? register.email.required))
        throw new HTTPError_1.HTTPError("Require an email address at sign-up before requiring a verified email", 400);
};
const blankToNull = (value) => (typeof value === "string" ? value.trim() || null : value);
const nullBlanks = (section, keep = []) => Object.fromEntries(Object.entries(section ?? {}).map(([k, v]) => [k, keep.includes(k) ? v : blankToNull(v)]));
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Get the instance settings editable from the admin dashboard",
}), (req, res) => {
    res.json(pickSettings());
});
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminSettingsUpdateSchema",
    description: "Update instance information, client branding, registration, instance invites, captcha, rate limits and e2ee limits",
}), async (req, res) => {
    const body = req.body;
    const identityBlockedTerms = body.user?.identityBlockedTerms;
    if (identityBlockedTerms !== undefined &&
        (identityBlockedTerms.length > 256 || identityBlockedTerms.some((term) => term.length > 64 || !/^[\p{L}\p{N}]+$/u.test(term.trim()))))
        throw new HTTPError_1.HTTPError("Blocked identity names must contain up to 256 words of up to 64 letters or numbers", 400);
    const general = nullBlanks(body.general);
    if (typeof body.general?.instanceName === "string") {
        if (body.general.instanceName.trim())
            general.instanceName = body.general.instanceName.trim();
        else
            delete general.instanceName;
    }
    const client = nullBlanks(body.client);
    if (typeof body.client?.instanceName === "string") {
        if (body.client.instanceName.trim())
            client.instanceName = body.client.instanceName.trim();
        else
            delete client.instanceName;
    }
    if (body.client?.loadingSvg !== undefined)
        client.loadingSvg = (0, LoadingScreen_1.validateLoadingSvg)(body.client.loadingSvg);
    if (body.client?.loadingTips !== undefined)
        client.loadingTips = (0, LoadingScreen_1.validateLoadingTips)(body.client.loadingTips);
    const captcha = nullBlanks(body.captcha, ["secret"]);
    if (typeof captcha.secret === "string") {
        if (captcha.secret.trim())
            captcha.secret = captcha.secret.trim();
        else
            delete captcha.secret;
    }
    if (typeof captcha.instance === "string")
        captcha.instance = captcha.instance.replace(/\/+$/, "");
    const nextCaptcha = { ...util_2.Config.get().security.captcha, ...captcha };
    if (nextCaptcha.capMode === "standalone") {
        if (!nextCaptcha.instance || !nextCaptcha.sitekey || !nextCaptcha.secret)
            throw new HTTPError_1.HTTPError("Cap Standalone requires a server URL, site key and secret. Choose Cap core to run verification locally.", 400);
        let url;
        try {
            url = new URL(String(nextCaptcha.instance));
        }
        catch {
            throw new HTTPError_1.HTTPError("Enter a valid Cap Standalone server URL", 400);
        }
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash)
            throw new HTTPError_1.HTTPError("Use an HTTP or HTTPS Cap Standalone URL without credentials, query parameters or a fragment", 400);
    }
    assertVerificationRequiresEmail(body);
    const network = {};
    if (body.network?.forwardedFor !== undefined)
        network.forwardedFor = body.network.forwardedFor || null;
    if (body.network?.trustedProxies !== undefined) {
        const trusted = body.network.trustedProxies?.trim() || null;
        if (trusted) {
            const valid = (entry) => {
                if (["loopback", "linklocal", "uniquelocal"].includes(entry))
                    return true;
                const [address, prefix, extra] = entry.split("/");
                const family = (0, node_net_1.isIP)(address);
                if (!family || extra !== undefined)
                    return false;
                return prefix === undefined || (/^\d{1,3}$/.test(prefix) && Number(prefix) <= (family === 4 ? 32 : 128));
            };
            if (!trusted.split(",").every((entry) => valid(entry.trim())))
                throw new HTTPError_1.HTTPError("Trusted proxies must be addresses, CIDR ranges or the names loopback, linklocal and uniquelocal, separated by commas", 400);
        }
        network.trustedProxies = trusted;
    }
    const { login, register: registerRate, ...rate } = body.rate ?? {};
    // a list replaces the old one; merging would keep entries that were taken off it
    const { blacklistedUsernames, ...register } = body.register ?? {};
    if (blacklistedUsernames)
        util_2.Config.get().register.blacklistedUsernames = [...new Set(blacklistedUsernames.map((name) => name.trim().toLowerCase()).filter(Boolean))];
    if (body.guild?.defaultFeatures)
        util_2.Config.get().guild.defaultFeatures = [...new Set(body.guild.defaultFeatures.map((value) => value.trim().toUpperCase()).filter(Boolean))];
    if (body.client?.loadingTips !== undefined)
        util_2.Config.get().client.loadingTips = client.loadingTips;
    if (identityBlockedTerms !== undefined)
        util_2.Config.get().user.identityBlockedTerms = [...new Set(identityBlockedTerms.map((term) => term.trim()))];
    await util_2.Config.set({
        general,
        client,
        externalRequests: body.externalRequests ?? {},
        guild: {
            ...(body.guild?.publicThreadsInvitable === undefined ? {} : { publicThreadsInvitable: body.guild.publicThreadsInvitable }),
            ...(body.guild?.discovery?.hideJoinedGuilds === undefined ? {} : { discovery: { hideJoinedGuilds: body.guild.discovery.hideJoinedGuilds } }),
        },
        register,
        login: body.login ?? {},
        defaults: body.defaults ?? {},
        passwordReset: body.passwordReset ?? {},
        security: { captcha, ...network },
        limits: {
            ...body.limits,
            rate: {
                ...rate,
                routes: {
                    auth: {
                        ...(login ? { login } : {}),
                        ...(registerRate ? { register: registerRate } : {}),
                    },
                },
            },
            e2ee: body.e2ee ?? {},
        },
    });
    res.json(pickSettings());
});
exports.default = router;
//# sourceMappingURL=settings.js.map