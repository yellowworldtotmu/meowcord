import fs from "node:fs/promises";
import { join } from "node:path";
import { Response } from "express";
import { DEFAULT_AVATAR_COLORS, DEFAULT_AVATARS_FOLDER, defaultAvatarSvg } from "@spacebar/util";

export const sendDefaultAvatar = async (res: Response, user_id: string) => {
    if (!/^\d{1,20}$/.test(user_id)) return false;
    // A missing file must never be cached as if it were the user's avatar: the
    // upload can land later under the same URL, and the CDN's normal 6 hour
    // immutable header would keep the placeholder in browsers until it expires.
    res.set("Cache-Control", "no-store, max-age=0");
    const index = Number(BigInt(user_id) >> 22n) % DEFAULT_AVATAR_COLORS.length;
    const file = join(DEFAULT_AVATARS_FOLDER, `${index}.png`);
    if (await fs.stat(file).catch(() => null)) {
        res.type("png").sendFile(file, { cacheControl: false, dotfiles: "allow" });
        return true;
    }
    res.type("image/svg+xml").send(defaultAvatarSvg(index));
    return true;
};
