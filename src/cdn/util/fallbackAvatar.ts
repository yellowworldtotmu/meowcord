import fs from "node:fs/promises";
import { join } from "node:path";
import { Response } from "express";
import { DEFAULT_AVATAR_COLORS, DEFAULT_AVATARS_FOLDER, defaultAvatarSvg } from "@spacebar/util";

export const sendDefaultAvatar = async (res: Response, user_id: string) => {
    if (!/^\d{1,20}$/.test(user_id)) return false;
    const index = Number(BigInt(user_id) >> 22n) % DEFAULT_AVATAR_COLORS.length;
    const file = join(DEFAULT_AVATARS_FOLDER, `${index}.png`);
    if (await fs.stat(file).catch(() => null)) {
        res.type("png").sendFile(file, { cacheControl: false, dotfiles: "allow" });
        return true;
    }
    res.type("image/svg+xml").send(defaultAvatarSvg(index));
    return true;
};
