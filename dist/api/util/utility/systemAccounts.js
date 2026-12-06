"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSystemAccount = void 0;
exports.getSystemAccount = getSystemAccount;
exports.sendSystemDM = sendSystemDM;
exports.sendEncryptedSystemDM = sendEncryptedSystemDM;
const Sql_1 = require("@spacebar/database/Sql");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Message_1 = require("../handlers/Message");
const systemEncryption_1 = require("./systemEncryption");
const e2ee_1 = require("./e2ee");
const safetyMessageText_1 = require("./safetyMessageText");
const DirectMessage_1 = require("../handlers/DirectMessage");
// Two accounts the server speaks through. "official" is a real system account (clients show it as OFFICIAL and
// its dms are read-only); "appeals" is a verified bot, because clients don't allow reactions in system dms and
// staff vote on appeals with reactions. Both are marked with the SYSTEM user flag (private flags only), which nothing
// else sets, so a regular user can never be mistaken for one. They're found by that flag, not by fields an admin can edit.
const SYSTEM_MARKER = Number(schemas_1.UserFlags.FLAGS.SYSTEM);
const ACCOUNTS = {
    official: {
        username: "official",
        name: () => util_1.Config.get().general.instanceName,
        system: true,
        bot: false,
    },
    appeals: {
        username: "appeals",
        name: () => `${util_1.Config.get().general.instanceName} Appeals`,
        system: false,
        bot: true,
    },
};
// just enough to post (sending, reacting) and to dm everyone at once for announcements
const SYSTEM_RIGHTS = (util_1.Rights.FLAGS.SEND_MESSAGES | util_1.Rights.FLAGS.SELF_ADD_REACTIONS | util_1.Rights.FLAGS.BYPASS_RATE_LIMITS).toString();
const cachedIds = {};
const accountFlights = new Map();
async function getSystemAccount(kind) {
    let flight = accountFlights.get(kind);
    if (!flight) {
        flight = loadSystemAccount(kind).finally(() => accountFlights.delete(kind));
        accountFlights.set(kind, flight);
    }
    return flight;
}
async function loadSystemAccount(kind) {
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new Error("Database unavailable");
    return database.transaction(async (manager) => {
        await (0, Sql_1.lockTransaction)(manager, `system-account:${kind}`);
        const users = manager.getRepository(database_1.User);
        const settingsRepository = manager.getRepository(database_1.UserSettings);
        const spec = ACCOUNTS[kind];
        const cached = cachedIds[kind] ? await users.findOne({ where: { id: cachedIds[kind] } }) : null;
        // the oldest one wins, so an instance that ended up with copies keeps using the same account
        const found = (cached && cached.username === spec.username && cached.bot === spec.bot && (Number(cached.flags) & SYSTEM_MARKER) !== 0 ? cached : null) ??
            (await users.find({
                where: { username: spec.username, bot: spec.bot },
                order: { created_at: "ASC" },
            })).find((u) => (Number(u.flags) & SYSTEM_MARKER) !== 0);
        let user = found;
        if (!user) {
            const settings = database_1.UserSettings.create({ locale: "en-US" });
            user = database_1.User.create({
                id: util_1.Snowflake.generate(),
                username: spec.username,
                discriminator: "0",
                global_name: spec.name(),
                system: spec.system,
                bot: spec.bot,
                verified: true,
                flags: SYSTEM_MARKER,
                public_flags: spec.bot ? Number(schemas_1.UserFlags.FLAGS.VERIFIED_BOT) : 0,
                rights: SYSTEM_RIGHTS,
                premium: false,
                premium_type: 0,
                // no password and no email, so nobody can log in as it
                data: { hash: undefined, valid_tokens_since: new Date() },
                settings,
                created_at: new Date(),
            });
            await settingsRepository.save(settings);
            await users.save(user);
            console.log(`[System] Created the ${kind} account (${user.id})`);
        }
        else {
            // follow the instance name when it changes, and put back anything else that drifted: older accounts had the
            // 0000 discriminator, and admin panel edits used to clear `system` and save the default premium onto them
            const expected = {
                global_name: spec.name(),
                rights: SYSTEM_RIGHTS,
                discriminator: "0",
                system: spec.system,
                premium: false,
                premium_type: 0,
                premium_since: null,
            };
            const drifted = Object.keys(expected).filter((key) => String(user[key] ?? null) !== String(expected[key] ?? null));
            if (drifted.length) {
                Object.assign(user, expected);
                await users.update({ id: user.id }, expected);
                if (cachedIds[kind] !== user.id)
                    console.log(`[System] Repaired the ${kind} account (${user.id}): ${drifted.join(", ")}`);
            }
        }
        cachedIds[kind] = user.id;
        return user;
    });
}
const isSystemAccount = async (user_id) => (await Promise.all(Object.keys(ACCOUNTS).map((k) => getSystemAccount(k)))).some((u) => u.id === user_id);
exports.isSystemAccount = isSystemAccount;
const SAFETY_CARD_TYPES = ["safety_system_notification", "safety_policy_notice"];
const isSafetyCard = (embed) => SAFETY_CARD_TYPES.includes(String(embed.type));
async function sendSystemDM(kind, recipientId, message) {
    return sendEncryptedSystemDM(await getSystemAccount(kind), recipientId, message);
}
async function sendEncryptedSystemDM(sender, recipientId, message) {
    const id = message.id ?? util_1.Snowflake.generate();
    const existing = await database_1.Message.findOne({ where: { id } });
    if (existing) {
        if (existing.author_id !== sender.id)
            throw new Error("System message id collision");
        return existing;
    }
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new Error("Database unavailable");
    const [found] = await database.query(`SELECT r.channel_id FROM recipients r JOIN channels c ON c.id=r.channel_id
        WHERE r.user_id=$1 AND c.type=$3 AND EXISTS (SELECT 1 FROM recipients other WHERE other.channel_id=r.channel_id AND other.user_id=$2)
        AND NOT EXISTS (SELECT 1 FROM recipients extra WHERE extra.channel_id=r.channel_id AND extra.user_id NOT IN ($1,$2)) LIMIT 1`, [recipientId, sender.id, schemas_1.ChannelType.DM]);
    const channel = found
        ? await database_1.Channel.findOneOrFail({
            where: { id: found.channel_id },
            relations: { recipients: true },
        })
        : await database_1.Channel.create({
            type: schemas_1.ChannelType.DM,
            created_at: new Date(),
            e2ee_enabled_at: new Date(),
            nsfw: false,
            recipients: [sender.id, recipientId].map((user_id) => database_1.Recipient.create({ user_id, closed: true })),
        }).save();
    await database_1.Channel.ensureDefaultPrivateEncryption(channel, sender.id);
    const files = message.encryptedFiles ?? (0, systemEncryption_1.encryptSystemFiles)(message.files ?? []);
    const text = [message.content, ...(message.embeds ?? []).flatMap(safetyMessageText_1.systemEmbedText)].filter(Boolean).join("\n\n");
    const cards = (message.embeds ?? []).filter(isSafetyCard).map((embed) => ({
        type: String(embed.type),
        fields: (embed.fields ?? []).map((field) => ({ name: field.name, value: field.value })),
    }));
    const encrypted = await (0, systemEncryption_1.encryptSystemPayload)(sender, [recipientId], channel.id, id, {
        content: text,
        ...(files.length ? { attachments: files.map((file) => file.meta) } : {}),
        ...(cards.length ? { embeds: cards } : {}),
    });
    await (0, DirectMessage_1.reopenDirectMessage)(channel, sender.id, { neverMessageRequest: true });
    const attachments = files.length ? await (0, util_1.uploadMessageFiles)(`/attachments/${channel.id}/${id}`, files) : undefined;
    return (0, Message_1.sendMessage)({
        id,
        nonce: id,
        channel_id: channel.id,
        author_id: sender.id,
        content: e2ee_1.E2EE_FALLBACK_CONTENT,
        embeds: [],
        encrypted,
        reactions: message.reactions,
        attachments,
    });
}
//# sourceMappingURL=systemAccounts.js.map