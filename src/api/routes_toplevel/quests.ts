import fs from "node:fs/promises";
import path from "node:path";
import express, { Request, Response, Router } from "express";
import { route } from "@spacebar/api/middlewares";
import { brandPage, PUBLIC_ASSETS_FOLDER } from "@spacebar/util";

const router = Router({ mergeParams: true });
const PAGE_FOLDER = path.join(PUBLIC_ASSETS_FOLDER, "quests");

router.get(
    "/",
    route({
        spacebarOnly: true,
        authentication: "never",
    }),
    async (req: Request, res: Response) => {
        const page = await fs.readFile(path.join(PAGE_FOLDER, "index.html"), "utf8");
        res.set("Cache-Control", "no-cache").type("html").send(brandPage(page));
    },
);

router.use(
    express.static(PAGE_FOLDER, {
        index: false,
        setHeaders: (res) => res.set("Cache-Control", "no-cache"),
    }),
);

export default router;
