const { test } = require("node:test");
const assert = require("node:assert/strict");

const database = process.env.DATABASE;
process.env.DATABASE ??= "postgres://localhost/fosscord_quests_unused";
const quests = require("../../dist/api/util/utility/quests");
const { QuestProgress } = require("../../dist/database/entities/Quest");
if (database === undefined) delete process.env.DATABASE;

const quest = (overrides = {}) => ({
    id: "1",
    name: "Test quest",
    description: "Do the thing.",
    task_type: "MESSAGE",
    target: 10,
    reward_badge_id: null,
    starts_at: new Date(Date.now() - 60_000),
    ends_at: null,
    enabled: true,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
});

test("quest task labels use singular and plural wording", () => {
    assert.equal(quests.questTaskLabel("MESSAGE", 1), "Send 1 message");
    assert.equal(quests.questTaskLabel("MESSAGE", 12), "Send 12 messages");
    assert.equal(quests.questTaskLabel("REACTION", 1), "Add 1 reaction");
    assert.equal(quests.questTaskLabel("REACTION", 3), "Add 3 reactions");
    assert.equal(quests.questTaskLabel("VOICE_MINUTE", 1), "Spend 1 minute in voice");
    assert.equal(quests.questTaskLabel("VOICE_MINUTE", 60), "Spend 60 minutes in voice");
});

test("a quest is active only inside its enabled window", () => {
    const now = Date.now();
    assert.equal(quests.isQuestActive(quest({ starts_at: new Date(now - 1000), ends_at: null }), now), true);
    assert.equal(quests.isQuestActive(quest({ starts_at: new Date(now + 60_000), ends_at: null }), now), false);
    assert.equal(quests.isQuestActive(quest({ starts_at: new Date(now - 60_000), ends_at: new Date(now - 1) }), now), false);
    assert.equal(quests.isQuestActive(quest({ enabled: false }), now), false);
});

test("quest serialization clamps progress and marks completion and claims", () => {
    const complete = quests.serializeQuest(quest(), {
        quest_id: "1",
        user_id: "2",
        progress: 12,
        enrolled_at: new Date(),
        completed_at: new Date(),
        claimed_at: null,
        voice_synced_at: null,
        updated_at: new Date(),
    });
    assert.equal(complete.progress, 10);
    assert.equal(complete.enrolled, true);
    assert.equal(complete.completed, true);
    assert.equal(complete.claimed, false);
    assert.equal(complete.reward, null);

    const claimed = quests.serializeQuest(quest(), {
        quest_id: "1",
        user_id: "2",
        progress: 10,
        enrolled_at: new Date(),
        completed_at: new Date(),
        claimed_at: new Date(),
        voice_synced_at: null,
        updated_at: new Date(),
    });
    assert.equal(claimed.claimed, true);

    const fresh = quests.serializeQuest(quest());
    assert.equal(fresh.progress, 0);
    assert.equal(fresh.enrolled, false);
    assert.equal(fresh.completed, false);
});

test("quest validation accepts a simple quest and rejects bad fields", async () => {
    const input = await quests.normalizeQuestInput({ name: "  First quest  ", description: "Say hi", task_type: "MESSAGE", target: 5 });
    assert.equal(input.name, "First quest");
    assert.equal(input.description, "Say hi");
    assert.equal(input.target, 5);
    assert.equal(input.reward_badge_id, null);
    assert.equal(input.enabled, true);

    await assert.rejects(() => quests.normalizeQuestInput({ name: "", task_type: "MESSAGE", target: 5 }), /name/i);
    await assert.rejects(() => quests.normalizeQuestInput({ name: "Bad task", task_type: "PLAY", target: 5 }), /task/i);
    await assert.rejects(() => quests.normalizeQuestInput({ name: "Bad target", task_type: "MESSAGE", target: 0 }), /target/i);
    await assert.rejects(
        () =>
            quests.normalizeQuestInput({
                name: "Backwards",
                task_type: "MESSAGE",
                target: 5,
                starts_at: "2026-01-02T00:00:00.000Z",
                ends_at: "2026-01-01T00:00:00.000Z",
            }),
        /after/i,
    );
});

test("the quest task list and limits stay explicit", () => {
    assert.deepEqual(quests.QUEST_TASK_TYPES, ["MESSAGE", "REACTION", "VOICE_MINUTE"]);
    assert.equal(quests.QUEST_LIMITS.target, 1_000_000);
    assert.equal(quests.QUEST_LIMITS.quests, 100);
});

test("changing a quest's task clears completion so its old reward cannot be claimed", async () => {
    const previousCount = QuestProgress.count;
    const previousRepository = QuestProgress.getRepository;
    const updates = [];
    QuestProgress.count = async () => 0;
    QuestProgress.getRepository = () => ({
        manager: {
            transaction: async (run) =>
                run({
                    save: async () => {},
                    find: async () => [{ quest_id: "1", user_id: "2", progress: 10, completed_at: new Date(), claimed_at: null, voice_synced_at: new Date() }],
                    update: async (_table, _where, patch) => updates.push(patch),
                }),
        },
    });

    try {
        const existing = quest({ id: "1", task_type: "MESSAGE", target: 10 });
        existing.save = async () => {};
        await quests.updateQuest(existing, {
            name: "Test quest",
            description: "Do the thing.",
            task_type: "REACTION",
            target: 10,
        });
    } finally {
        QuestProgress.count = previousCount;
        QuestProgress.getRepository = previousRepository;
    }

    assert.equal(updates.length, 1);
    assert.equal(updates[0].progress, 0);
    assert.equal(updates[0].completed_at, null);
    assert.equal(updates[0].voice_synced_at, null);
});
