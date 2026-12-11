import { Badge, Quest, QuestProgress, VoiceState } from "@spacebar/database";
import type { QuestTaskType } from "@spacebar/database";
import { isSqlite, sqlArrayAppend, sqlArrayIncludes } from "@spacebar/database/Sql";
import { Config, Snowflake } from "@spacebar/util";
import { HTTPError } from "lambert-server/HTTPError";
import { EntityManager, In, IsNull, Not } from "typeorm";
import { STAFF_BADGE_ID } from "./staffBadge";

export const QUEST_TASK_TYPES: readonly QuestTaskType[] = ["MESSAGE", "REACTION", "VOICE_MINUTE"];
export const QUEST_LIMITS = {
    name: 100,
    description: 1000,
    target: 1_000_000,
    quests: 100,
} as const;

export const questTaskLabel = (task: QuestTaskType, target: number) => {
    switch (task) {
        case "MESSAGE":
            return `Send ${target} ${target === 1 ? "message" : "messages"}`;
        case "REACTION":
            return `Add ${target} ${target === 1 ? "reaction" : "reactions"}`;
        case "VOICE_MINUTE":
            return `Spend ${target} ${target === 1 ? "minute" : "minutes"} in voice`;
    }
};

export const isQuestActive = (quest: Pick<Quest, "enabled" | "starts_at" | "ends_at">, now = Date.now()) => {
    const start = new Date(quest.starts_at).getTime();
    const end = quest.ends_at ? new Date(quest.ends_at).getTime() : Number.POSITIVE_INFINITY;
    return quest.enabled && start <= now && end > now;
};

export const badgeIconUrl = (icon: string) => {
    const base = (Config.get().cdn.endpointPublic || Config.get().api.endpointPublic || "").replace(/\/$/, "");
    return `${base}/badge-icons/${icon}.png`;
};

const publicBadge = (badge?: Badge | null) =>
    badge
        ? {
              badge_id: badge.id,
              name: badge.description,
              icon_url: badgeIconUrl(badge.icon),
              link: badge.link ?? null,
          }
        : null;

export const serializeQuest = (quest: Quest, progress?: QuestProgress | null, badge?: Badge | null) => {
    const current = Math.max(0, Math.min(quest.target, progress?.progress ?? 0));
    return {
        id: quest.id,
        name: quest.name,
        description: quest.description,
        task_type: quest.task_type,
        task: questTaskLabel(quest.task_type, quest.target),
        target: quest.target,
        progress: current,
        enrolled: !!progress,
        completed: !!progress && (!!progress.completed_at || current >= quest.target),
        claimed: !!progress?.claimed_at,
        starts_at: quest.starts_at,
        ends_at: quest.ends_at ?? null,
        enabled: quest.enabled,
        reward: publicBadge(badge ?? quest.reward_badge),
    };
};

let activeCache: { at: number; quests: Quest[] } | null = null;
const ACTIVE_CACHE_MS = 15_000;

export const invalidateQuestCache = () => {
    activeCache = null;
};

export async function activeQuests() {
    const now = Date.now();
    if (activeCache && now - activeCache.at < ACTIVE_CACHE_MS) return activeCache.quests;
    const rows = await Quest.find({ where: { enabled: true }, order: { created_at: "DESC" } });
    const quests = rows.filter((quest) => isQuestActive(quest, now));
    activeCache = { at: now, quests };
    return quests;
}

const progressStatement = `UPDATE "quest_progress" SET
    "progress" = CASE WHEN "progress" + $3 >= $4 THEN $4 ELSE "progress" + $3 END,
    "completed_at" = CASE WHEN "progress" + $3 >= $4 THEN COALESCE("completed_at", $5) ELSE "completed_at" END,
    "updated_at" = $5`;

export async function recordQuestProgress(user_id: string, task_type: QuestTaskType, amount: number) {
    if (!Number.isInteger(amount) || amount <= 0) return;
    const quests = (await activeQuests()).filter((quest) => quest.task_type === task_type);
    if (!quests.length) return;
    const now = new Date();
    for (const quest of quests) {
        await QuestProgress.query(
            `${progressStatement}
            WHERE "user_id" = $1 AND "quest_id" = $2 AND "claimed_at" IS NULL AND "completed_at" IS NULL`,
            [user_id, quest.id, amount, quest.target, now],
        );
    }
}

async function syncVoiceProgressNow(user_id: string) {
    const voice = await VoiceState.findOne({
        where: { user_id, channel_id: Not(IsNull()) },
        select: { user_id: true, connected_at: true },
    });
    if (!voice?.connected_at) return;

    const quests = (await activeQuests()).filter((quest) => quest.task_type === "VOICE_MINUTE");
    if (!quests.length) return;

    const rows = await QuestProgress.find({
        where: { user_id, quest_id: In(quests.map((quest) => quest.id)), claimed_at: IsNull(), completed_at: IsNull() },
    });
    if (!rows.length) return;

    const nowSeconds = Date.now() / 1000;
    for (const row of rows) {
        const quest = quests.find((candidate) => candidate.id === row.quest_id);
        if (!quest) continue;
        const enrolled = new Date(row.enrolled_at).getTime() / 1000;
        const synced = row.voice_synced_at ? new Date(row.voice_synced_at).getTime() / 1000 : 0;
        const from = Math.max(voice.connected_at, enrolled, synced);
        const minutes = Math.floor((nowSeconds - from) / 60);
        if (minutes <= 0) continue;
        const covered = new Date((from + minutes * 60) * 1000);
        const now = new Date();
        await QuestProgress.query(
            `${progressStatement}, "voice_synced_at" = $6
            WHERE "user_id" = $1 AND "quest_id" = $2 AND "claimed_at" IS NULL AND "completed_at" IS NULL`,
            [user_id, row.quest_id, minutes, quest.target, now, covered],
        );
    }
}

const voiceSyncs = new Map<string, Promise<void>>();

export function syncVoiceProgress(user_id: string): Promise<void> {
    const previous = voiceSyncs.get(user_id) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(() => syncVoiceProgressNow(user_id));
    voiceSyncs.set(user_id, next);
    next.finally(() => {
        if (voiceSyncs.get(user_id) === next) voiceSyncs.delete(user_id);
    }).catch(() => undefined);
    return next;
}

let voiceTicker: NodeJS.Timeout | null = null;

export function startQuestVoiceTicker() {
    if (voiceTicker) return;
    voiceTicker = setInterval(() => {
        activeQuests()
            .then((quests) => {
                if (!quests.some((quest) => quest.task_type === "VOICE_MINUTE")) return;
                return VoiceState.find({ where: { channel_id: Not(IsNull()) }, select: { user_id: true } }).then((rows) =>
                    Promise.all(rows.map((row) => syncVoiceProgress(row.user_id).catch(() => undefined))),
                );
            })
            .catch((error) => console.error("[Quests] voice progress ticker failed", error));
    }, 60_000);
    voiceTicker.unref();
}

export async function enrollQuest(user_id: string, quest_id: string) {
    const quest = await Quest.findOne({ where: { id: quest_id } });
    if (!quest) throw new HTTPError("Quest not found", 404);
    if (!isQuestActive(quest)) throw new HTTPError("This quest is not active", 400);

    await QuestProgress.createQueryBuilder()
        .insert()
        .values({
            quest_id,
            user_id,
            progress: 0,
            enrolled_at: new Date(),
            completed_at: null,
            claimed_at: null,
            voice_synced_at: null,
            updated_at: new Date(),
        })
        .orIgnore()
        .execute();
    return QuestProgress.findOneOrFail({ where: { quest_id, user_id } });
}

async function grantBadge(manager: EntityManager, user_id: string, badge_id: string) {
    if (isSqlite()) {
        await manager.query(
            `UPDATE "users" SET "badge_ids" = ${sqlArrayAppend('"badge_ids"', "CAST($1 AS bigint)")}
             WHERE "id" = $2 AND NOT (${sqlArrayIncludes("CAST($1 AS bigint)", `COALESCE("badge_ids", '[]')`)} )`,
            [badge_id, user_id],
        );
        return;
    }
    await manager.query(
        `UPDATE "users" SET "badge_ids" = ${sqlArrayAppend('"badge_ids"', "CAST($1 AS bigint)")}
         WHERE "id" = $2 AND NOT (${sqlArrayIncludes("CAST($1 AS bigint)", `COALESCE("badge_ids", '{}')`)} )`,
        [badge_id, user_id],
    );
}

export async function claimQuest(user_id: string, quest_id: string) {
    const quest = await Quest.findOne({ where: { id: quest_id } });
    if (!quest) throw new HTTPError("Quest not found", 404);
    await syncVoiceProgress(user_id);
    const progress = await QuestProgress.findOne({ where: { quest_id, user_id } });
    if (!progress) throw new HTTPError("Start this quest before you claim its reward", 400);
    if (progress.claimed_at) return { quest, progress, already_claimed: true };
    if (!progress.completed_at && progress.progress < quest.target) throw new HTTPError("This quest is not complete yet", 400);
    if (quest.reward_badge_id && !(await Badge.findOne({ where: { id: quest.reward_badge_id }, select: { id: true } })))
        throw new HTTPError("This quest's reward is unavailable", 400);

    const now = new Date();
    const claimed = await QuestProgress.getRepository().manager.transaction(async (manager) => {
        const result = await manager.update(QuestProgress, { quest_id, user_id, claimed_at: IsNull() }, { claimed_at: now, updated_at: now });
        if (!result.affected) return false;
        if (quest.reward_badge_id) await grantBadge(manager, user_id, quest.reward_badge_id);
        return true;
    });

    return {
        quest,
        progress: await QuestProgress.findOneOrFail({ where: { quest_id, user_id } }),
        already_claimed: !claimed,
    };
}

async function badgesFor(quests: Quest[]) {
    const ids = [...new Set(quests.map((quest) => quest.reward_badge_id).filter((id): id is string => !!id))];
    const rows = ids.length ? await Badge.find({ where: { id: In(ids) } }) : [];
    return new Map(rows.map((badge) => [badge.id, badge]));
}

export async function userQuests(user_id: string) {
    await syncVoiceProgress(user_id);
    const [quests, progress] = await Promise.all([activeQuests(), QuestProgress.find({ where: { user_id } })]);
    const activeIds = new Set(quests.map((quest) => quest.id));
    const completedIds = progress.filter((row) => row.completed_at && !row.claimed_at && !activeIds.has(row.quest_id)).map((row) => row.quest_id);
    const completed = completedIds.length ? await Quest.find({ where: { id: In(completedIds) } }) : [];
    const all = [...quests, ...completed];
    const byQuest = new Map(progress.map((row) => [row.quest_id, row]));
    const badges = await badgesFor(all);
    return all
        .filter((quest) => !byQuest.get(quest.id)?.claimed_at)
        .map((quest) => serializeQuest(quest, byQuest.get(quest.id), quest.reward_badge_id ? badges.get(quest.reward_badge_id) : null));
}

export async function claimedQuests(user_id: string) {
    const rows = await QuestProgress.find({ where: { user_id, claimed_at: Not(IsNull()) } });
    if (!rows.length) return [];
    const quests = await Quest.find({ where: { id: In(rows.map((row) => row.quest_id)) } });
    const byId = new Map(quests.map((quest) => [quest.id, quest]));
    const badges = await badgesFor(quests);
    return rows.flatMap((row) => {
        const quest = byId.get(row.quest_id);
        return quest ? [serializeQuest(quest, row, quest.reward_badge_id ? badges.get(quest.reward_badge_id) : null)] : [];
    });
}

export async function questForUser(user_id: string, quest_id: string) {
    const quest = await Quest.findOne({ where: { id: quest_id } });
    if (!quest) throw new HTTPError("Quest not found", 404);
    await syncVoiceProgress(user_id);
    const [progress, badge] = await Promise.all([
        QuestProgress.findOne({ where: { quest_id, user_id } }),
        quest.reward_badge_id ? Badge.findOne({ where: { id: quest.reward_badge_id } }) : Promise.resolve(null),
    ]);
    return serializeQuest(quest, progress, badge);
}

export async function adminQuests() {
    const quests = await Quest.find({ order: { created_at: "DESC" } });
    const badges = await badgesFor(quests);
    const result = [];
    for (const quest of quests) {
        const [enrolled, completed, claimed] = await Promise.all([
            QuestProgress.count({ where: { quest_id: quest.id } }),
            QuestProgress.count({ where: { quest_id: quest.id, completed_at: Not(IsNull()) } }),
            QuestProgress.count({ where: { quest_id: quest.id, claimed_at: Not(IsNull()) } }),
        ]);
        result.push({
            ...serializeQuest(quest, undefined, quest.reward_badge_id ? badges.get(quest.reward_badge_id) : null),
            active: isQuestActive(quest),
            counts: { enrolled, completed, claimed },
        });
    }
    return result;
}

export type QuestInput = {
    name?: unknown;
    description?: unknown;
    task_type?: unknown;
    target?: unknown;
    reward_badge_id?: unknown;
    starts_at?: unknown;
    ends_at?: unknown;
    enabled?: unknown;
};

const parseDate = (value: unknown, field: string) => {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) throw new HTTPError(`${field} must be a date`, 400);
    return date;
};

export async function normalizeQuestInput(body: QuestInput, existing?: Quest) {
    const name = body.name !== undefined ? String(body.name).trim() : existing?.name;
    if (!name) throw new HTTPError("A quest needs a name", 400);
    if (name.length > QUEST_LIMITS.name) throw new HTTPError(`Quest names hold up to ${QUEST_LIMITS.name} characters`, 400);

    const description = body.description !== undefined ? String(body.description).trim() : (existing?.description ?? "");
    if (description.length > QUEST_LIMITS.description) throw new HTTPError(`Quest descriptions hold up to ${QUEST_LIMITS.description} characters`, 400);

    const task_type = (body.task_type !== undefined ? String(body.task_type) : existing?.task_type) as QuestTaskType;
    if (!QUEST_TASK_TYPES.includes(task_type)) throw new HTTPError("Unknown quest task", 400);

    const target = body.target !== undefined ? Number(body.target) : existing?.target;
    if (!Number.isInteger(target) || target === undefined || target < 1 || target > QUEST_LIMITS.target)
        throw new HTTPError(`A quest target is a whole number from 1 to ${QUEST_LIMITS.target}`, 400);

    const reward_badge_id =
        body.reward_badge_id !== undefined
            ? body.reward_badge_id === null || body.reward_badge_id === ""
                ? null
                : String(body.reward_badge_id)
            : (existing?.reward_badge_id ?? null);
    if (reward_badge_id === STAFF_BADGE_ID) throw new HTTPError("The staff badge is reserved for staff", 400);
    if (reward_badge_id && !(await Badge.findOne({ where: { id: reward_badge_id }, select: { id: true } }))) throw new HTTPError("That reward badge does not exist", 400);

    const starts_at = body.starts_at !== undefined ? parseDate(body.starts_at, "starts_at") : existing ? new Date(existing.starts_at) : new Date();
    const ends_at =
        body.ends_at !== undefined
            ? body.ends_at === null || body.ends_at === ""
                ? null
                : parseDate(body.ends_at, "ends_at")
            : existing?.ends_at
              ? new Date(existing.ends_at)
              : null;
    if (ends_at && ends_at <= starts_at) throw new HTTPError("A quest must end after it starts", 400);

    const enabled = body.enabled !== undefined ? body.enabled === true || body.enabled === "true" : (existing?.enabled ?? true);

    return { name, description, task_type, target, reward_badge_id, starts_at, ends_at, enabled };
}

export async function createQuest(body: QuestInput) {
    const input = await normalizeQuestInput(body);
    const quest = await Quest.create({
        id: Snowflake.generate(),
        ...input,
        created_at: new Date(),
        updated_at: new Date(),
    }).save();
    invalidateQuestCache();
    return quest;
}

export async function updateQuest(quest: Quest, body: QuestInput) {
    const input = await normalizeQuestInput(body, quest);
    const taskChanged = input.task_type !== quest.task_type;
    const targetChanged = input.target !== quest.target;
    const rewardChanged = input.reward_badge_id !== quest.reward_badge_id;
    if ((taskChanged || rewardChanged) && (await QuestProgress.count({ where: { quest_id: quest.id, claimed_at: Not(IsNull()) } })))
        throw new HTTPError("This quest has claimed rewards, so its task and reward cannot change", 400);

    const now = new Date();
    Object.assign(quest, input, { updated_at: now });
    if (!taskChanged && !targetChanged) await quest.save();
    else
        await QuestProgress.getRepository().manager.transaction(async (manager) => {
            await manager.save(quest);
            const rows = await manager.find(QuestProgress, { where: { quest_id: quest.id, claimed_at: IsNull() } });
            for (const row of rows) {
                const progress = taskChanged ? 0 : row.progress;
                const completed_at = taskChanged ? null : targetChanged ? (progress >= input.target ? (row.completed_at ?? now) : null) : row.completed_at;
                await manager.update(
                    QuestProgress,
                    { quest_id: row.quest_id, user_id: row.user_id },
                    {
                        ...(taskChanged ? { progress: 0, voice_synced_at: null } : {}),
                        ...(taskChanged || targetChanged ? { completed_at } : {}),
                        updated_at: now,
                    },
                );
            }
        });
    invalidateQuestCache();
    return quest;
}

export async function deleteQuest(quest: Quest) {
    await QuestProgress.delete({ quest_id: quest.id });
    await quest.remove();
    invalidateQuestCache();
}
