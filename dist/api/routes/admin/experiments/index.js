"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
let catalog;
const NAME = /["'`](20\d\d-\d\d-[a-z][a-z0-9]*(?:-[a-z0-9]+)*)["'`]/g;
const scanClient = async () => {
    const dir = node_path_1.default.join(util_1.ASSETS_FOLDER, "cache");
    const names = new Set();
    for (const file of await promises_1.default.readdir(dir).catch(() => [])) {
        if (!file.endsWith(".js"))
            continue;
        for (const match of (await promises_1.default.readFile(node_path_1.default.join(dir, file), "utf8")).matchAll(NAME))
            names.add(match[1]);
    }
    return [...names].sort().reverse();
};
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Experiments granted to users and guilds, plus the instance-wide overrides",
}), async (req, res) => {
    const { experiments, userExperiments, guildExperiments, rolloutExperiments } = util_1.Config.get().client;
    res.json({
        global: experiments,
        users: userExperiments ?? {},
        guilds: guildExperiments ?? {},
        rollouts: rolloutExperiments ?? {},
        users_total: await database_1.User.count({ where: { bot: false, federated_instance: (0, typeorm_1.IsNull)() } }),
    });
});
router.get("/catalog", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Experiment names found in the cached web client",
}), async (req, res) => {
    res.json(await (catalog ??= scanClient()));
});
router.put("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Grant (or with variant 0 revoke) an experiment for a user, a guild, or a user and their guilds",
}), async (req, res) => {
    const { target, name, variant = 1, include_owned_guilds, } = (req.body ?? {});
    const id = req.body?.id === "@me" ? req.user_id : req.body?.id;
    if (target !== "user" && target !== "guild" && target !== "global")
        throw new HTTPError_1.HTTPError("target must be user, guild or global", 400);
    if (target !== "global" && (typeof id !== "string" || !/^\d{1,32}$/.test(id)))
        throw new HTTPError_1.HTTPError("id must be a snowflake or @me", 400);
    if (typeof name !== "string" || !/^[\w.-]{1,128}$/.test(name) || ["__proto__", "constructor", "prototype"].includes(name))
        throw new HTTPError_1.HTTPError("name must be an experiment name", 400);
    if (!Number.isInteger(variant) || variant < 0 || variant > 1000)
        throw new HTTPError_1.HTTPError("variant must be a non-negative integer", 400);
    const client = util_1.Config.get().client;
    client.userExperiments ??= {};
    client.guildExperiments ??= {};
    const apply = (grants, key) => {
        if (variant === 0) {
            delete grants[key]?.[name];
            if (grants[key] && !Object.keys(grants[key]).length)
                delete grants[key];
        }
        else
            (grants[key] ??= {})[name] = variant;
    };
    const guilds = [];
    if (target === "global") {
        if (variant === 0)
            delete client.experiments[name];
        else
            client.experiments[name] = variant;
    }
    else if (target === "guild") {
        apply(client.guildExperiments, id);
        guilds.push(id);
    }
    else {
        apply(client.userExperiments, id);
        if (include_owned_guilds) {
            for (const guild of await database_1.Guild.find({ where: { owner_id: id }, select: { id: true } })) {
                apply(client.guildExperiments, guild.id);
                guilds.push(guild.id);
            }
        }
    }
    await util_1.Config.set({});
    res.json({ target, id, name, variant, guilds });
});
router.put("/rollout", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Roll an experiment out to a percentage of users (0 removes the rollout)",
}), async (req, res) => {
    const { name, percent, variant = 1 } = (req.body ?? {});
    if (typeof name !== "string" || !/^[\w.-]{1,128}$/.test(name) || ["__proto__", "constructor", "prototype"].includes(name))
        throw new HTTPError_1.HTTPError("name must be an experiment name", 400);
    if (typeof percent !== "number" || !(percent >= 0 && percent <= 100))
        throw new HTTPError_1.HTTPError("percent must be between 0 and 100", 400);
    if (!Number.isInteger(variant) || variant < 1 || variant > 1000)
        throw new HTTPError_1.HTTPError("variant must be a positive integer", 400);
    const client = util_1.Config.get().client;
    client.rolloutExperiments ??= {};
    const rounded = Math.round(percent * 100) / 100;
    if (rounded === 0)
        delete client.rolloutExperiments[name];
    else
        client.rolloutExperiments[name] = { percent: rounded, variant };
    await util_1.Config.set({});
    res.json({ name, percent: rounded, variant });
});
router.get("/rollout/:name/users", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Users an experiment rollout reaches",
}), async (req, res) => {
    const { name } = req.params;
    const rollout = util_1.Config.get().client.rolloutExperiments?.[name];
    if (!rollout)
        throw new HTTPError_1.HTTPError("No rollout for that experiment", 404);
    const after = req.query.after;
    if (after !== undefined && (typeof after !== "string" || !/^\d{1,32}$/.test(after)))
        throw new HTTPError_1.HTTPError("Invalid user cursor", 400);
    const page = await database_1.User.find({
        where: { bot: false, federated_instance: (0, typeorm_1.IsNull)(), ...(after ? { id: (0, typeorm_1.MoreThan)(after) } : {}) },
        select: { id: true, username: true, discriminator: true, global_name: true, avatar: true },
        order: { id: "ASC" },
        take: 2001,
    });
    const scanned = page.slice(0, 2000);
    const users = scanned
        .filter((user) => (0, util_1.inRollout)(name, user.id, rollout.percent))
        .map((user) => ({
        id: user.id,
        username: user.username,
        discriminator: user.discriminator,
        global_name: user.global_name ?? null,
        avatar: user.avatar,
        bucket: (0, util_1.rolloutBucket)(name, user.id),
    }));
    res.json({
        name,
        percent: rollout.percent,
        variant: rollout.variant,
        users,
        next_cursor: page.length > 2000 ? scanned.at(-1)?.id : null,
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map