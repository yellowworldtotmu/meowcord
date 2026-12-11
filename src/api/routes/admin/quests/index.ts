import { Request, Response, Router } from "express";
import { HTTPError } from "lambert-server/HTTPError";
import { route } from "@spacebar/api/middlewares";
import { Quest } from "@spacebar/database";
import { adminQuests, createQuest, deleteQuest, QUEST_LIMITS, updateQuest } from "@spacebar/api/util/utility/quests";
import { STAFF_BADGE_ID } from "@spacebar/api/util/utility/staffBadge";

const router = Router({ mergeParams: true });

const findQuest = async (id: string) => {
    const quest = await Quest.findOne({ where: { id } });
    if (!quest) throw new HTTPError("Quest not found", 404);
    return quest;
};

const serializeAdminQuest = async (id: string) => (await adminQuests()).find((quest) => quest.id === id);

router.get(
    "/",
    route({
        right: "OPERATOR",
        spacebarOnly: true,
        description: "Every quest with enrollment, completion and claim counts",
    }),
    async (req: Request, res: Response) => {
        res.json({ quests: await adminQuests(), reserved_badge_ids: [STAFF_BADGE_ID] });
    },
);

router.post(
    "/",
    route({
        right: "OPERATOR",
        spacebarOnly: true,
        description: "Create a free quest that rewards a profile badge",
    }),
    async (req: Request, res: Response) => {
        if ((await Quest.count()) >= QUEST_LIMITS.quests) throw new HTTPError(`An instance holds up to ${QUEST_LIMITS.quests} quests`, 400);
        const quest = await createQuest(req.body ?? {});
        res.status(201).json({ quest: await serializeAdminQuest(quest.id) });
    },
);

router.patch(
    "/:quest_id",
    route({
        right: "OPERATOR",
        spacebarOnly: true,
        description: "Edit a quest",
    }),
    async (req: Request, res: Response) => {
        const quest = await findQuest(req.params.quest_id as string);
        await updateQuest(quest, req.body ?? {});
        res.json({ quest: await serializeAdminQuest(quest.id) });
    },
);

router.delete(
    "/:quest_id",
    route({
        right: "OPERATOR",
        spacebarOnly: true,
        description: "Delete a quest and every member's progress on it",
        responses: { 204: {} },
    }),
    async (req: Request, res: Response) => {
        const quest = await findQuest(req.params.quest_id as string);
        await deleteQuest(quest);
        res.sendStatus(204);
    },
);

export default router;
