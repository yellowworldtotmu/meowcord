import { Request, Response, Router } from "express";
import { route } from "@spacebar/api/middlewares";
import { claimQuest, claimedQuests, enrollQuest, questForUser, userQuests } from "@spacebar/api/util/utility/quests";

const router = Router({ mergeParams: true });

router.get(
    "/@me",
    route({
        description: "Every active quest, with your progress and enrollment",
    }),
    async (req: Request, res: Response) => {
        res.json({
            quests: await userQuests(req.user_id),
            excluded_quests: [],
            quest_enrollment_blocked_until: null,
            quest_access_suspended_until: null,
        });
    },
);

router.get(
    "/@me/claimed",
    route({
        description: "Quests whose rewards you have claimed",
    }),
    async (req: Request, res: Response) => {
        res.json({ quests: await claimedQuests(req.user_id) });
    },
);

router.get("/decision", route({}), (req: Request, res: Response) => {
    res.json({
        request_id: null,
        quest: null,
        creative: null,
        ad_identifiers: null,
        ad_context: null,
        response_ttl_seconds: 86400,
    });
});

router.get("/get-decisions", route({}), (req: Request, res: Response) => {
    res.json({ request_id: null, decisions: [] });
});

router.post("/reset-recent-quest-completions", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.get(
    "/:quest_id",
    route({
        description: "One quest, with your progress",
    }),
    async (req: Request, res: Response) => {
        res.json({ quest: await questForUser(req.user_id, req.params.quest_id as string) });
    },
);

router.post(
    "/:quest_id/enroll",
    route({
        description: "Start a quest so your activity counts toward it",
    }),
    async (req: Request, res: Response) => {
        const quest_id = req.params.quest_id as string;
        await enrollQuest(req.user_id, quest_id);
        res.json({ quest: await questForUser(req.user_id, quest_id) });
    },
);

router.post(
    "/:quest_id/claim-reward",
    route({
        description: "Claim a completed quest's profile badge",
    }),
    async (req: Request, res: Response) => {
        const quest_id = req.params.quest_id as string;
        const result = await claimQuest(req.user_id, quest_id);
        res.json({ quest: await questForUser(req.user_id, quest_id), already_claimed: result.already_claimed });
    },
);

router.get("/:quest_id/preview", route({}), async (req: Request, res: Response) => {
    res.json({ quest: await questForUser(req.user_id, req.params.quest_id as string) });
});

router.get("/:quest_id/preview/status", route({}), (req: Request, res: Response) => {
    res.json({ status: "ELIGIBLE" });
});

router.get("/:quest_id/reward-code", route({}), (req: Request, res: Response) => {
    res.json({ code: null });
});

router.post("/:quest_id/heartbeat", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.post("/:quest_id/video-progress", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.post("/:quest_id/console/start", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.post("/:quest_id/console/stop", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.post("/:quest_id/preview/complete", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

router.post("/:quest_id/dismissible-content/:content_type/dismiss", route({}), (req: Request, res: Response) => {
    res.sendStatus(204);
});

export default router;
